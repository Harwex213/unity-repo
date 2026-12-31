using System;
using System.Collections.Generic;
using System.Linq;
using Hexwex.Core.Battle.Level;
using Hexwex.Core.Catalog;
using Hexwex.Core.Common;
using Hexwex.Core.Economy;
using Hexwex.Core.Island;
using Hexwex.Core.Island.Forge;
using Hexwex.Core.Model;

namespace Hexwex.Dev.Islands
{
    /// <summary>
    ///     Grows the generator's sets of plain, player's and enemy islands. The game's
    ///     <see cref="IslandForge" /> names and seeds them and deals out the biomes; the
    ///     figure, the climate and what stands on the land are added here. A plain type
    ///     without a figure and a climate is left wholly to it.
    /// </summary>
    public static class KindForge
    {
        public static List<KindIsland> Generate(IslandTypeSet set)
        {
            var lands = IslandForge.Generate(set.ToSpec());
            var islands = new List<KindIsland>();
            foreach (var type in set.Types)
                for (var number = 0; number < Math.Max(0, type.Land.Count); number += 1)
                    islands.Add(Forge(type, lands[islands.Count]));

            return islands;
        }

        /// <summary>Makes the land the game's forge grew into an island of the type.</summary>
        private static KindIsland Forge(IslandType type, ForgedIsland land)
        {
            var island = new KindIsland { Kind = type.Kind, Land = land };
            if (type.Kind == IslandKind.Plain && type.Shape == IslandShape.Blob && type.Naturalness <= 0) return island;

            // The monsters draw from a generator of their own: changing them leaves the land as it is.
            var enemyRng = Rng.FromText(land.Seed + ":enemy");
            var size = type.Land.IslandSize;
            IslandSpec raid = null;
            if (type.Kind == IslandKind.Enemy)
            {
                island.Tier = RaidRules.ClampTier(type.Enemy.Tier);
                raid = RaidRules.Roll(island.Tier, enemyRng);
                if (type.Enemy.SizeByTier && type.Land.Mode == BiomeAmountMode.Share) size = raid.Hexes.Count;
            }

            land.Hexes = Grow(type, size, Rng.FromText(land.Seed), out island.StrongholdHexId);

            if (type.Kind == IslandKind.Player && type.StrongholdPicks.TryGetValue(land.Seed, out var picked))
            {
                var hex = land.Hexes.Find(candidate => candidate.Id == picked);
                if (hex != null)
                {
                    island.StrongholdHexId = picked;
                    hex.Building = null;
                    hex.Workers = 0;
                }
            }

            if (raid != null) Settle(island, type.Enemy, raid, enemyRng);

            return island;
        }

        private static List<HexTile> Grow(IslandType type, int size, Rng rng, out string strongholdHexId)
        {
            var land = type.Land;
            var cells = type.Shape == IslandShape.Blob
                ? IslandForge.Outline(size, land.Compactness, rng)
                : Outline(size, land.Compactness, type.Shape, rng);
            var quotas = IslandForge.Quotas(land, cells.Count);
            var biomes = IslandForge.Paint(cells, quotas, land.Clumping, rng);
            Climate.Settle(cells, biomes, type.Naturalness, land.Clumping, rng);

            strongholdHexId = null;
            var hasFairStart = type.Kind == IslandKind.Player && type.FairStart > 0;
            if (type.Kind == IslandKind.Player)
            {
                var stronghold = FairStart.StrongholdIndex(cells);
                strongholdHexId = HexMath.HexId(cells[stronghold].Q, cells[stronghold].R);
                if (hasFairStart) FairStart.Ensure(cells, biomes, stronghold, type.FairStart, quotas, rng);
            }

            var hexes = cells.Select((cell, index) => new HexTile
                { Id = HexMath.HexId(cell.Q, cell.R), Q = cell.Q, R = cell.R, Biome = biomes[index] }).ToList();

            if (land.RequireBuildable && !hasFairStart) IslandGen.EnforceRequiredGroups(hexes, rng);

            var low = Math.Max(0, Math.Min(land.ToxicityMin, land.ToxicityMax));
            var high = Math.Min(Tax.DeadToxicityPct, Math.Max(land.ToxicityMin, land.ToxicityMax));
            foreach (var hex in hexes)
            {
                hex.Toxicity = rng.RandomInt(low, high);
                if (land.BuildingChance <= 0 || rng.Next() >= land.BuildingChance) continue;

                // The stronghold's hex stays free for it.
                var allowed = Buildings.ForGeneratedIsland(hex.Biome)
                    .FindAll(building => building.Id != BuildingId.Converter);
                if (allowed.Count == 0 || hex.Id == strongholdHexId) continue;

                hex.Building = rng.Pick(allowed).Id;
                hex.Workers = Population.WorkersPerBuilding;
            }

            return hexes;
        }

        /// <summary>
        ///     An outline pulled into a figure. It grows as <see cref="IslandForge.Outline" />
        ///     does, one touching hex at a time, but a hex outside the figure is hardly ever drawn.
        /// </summary>
        public static List<Axial> Outline(int size, double compactness, IslandShape shape, Rng rng)
        {
            size = Math.Max(IslandRecipe.MinSize, Math.Min(IslandRecipe.MaxSize, size));
            var power = Math.Max(0, Math.Min(1, compactness)) * 6;
            var mask = new ShapeMask(shape, size, rng);
            var cells = new List<Axial> { new(0, 0) };
            var taken = new HashSet<Axial> { new(0, 0) };

            while (cells.Count < size)
            {
                var touching = new Dictionary<Axial, int>();
                foreach (var cell in cells)
                foreach (var neighbor in HexMath.Neighbors(cell.Q, cell.R))
                    if (!taken.Contains(neighbor))
                        touching[neighbor] = touching.TryGetValue(neighbor, out var count) ? count + 1 : 1;

                // A fixed order, so the same seed picks the same hex on every machine.
                var frontier = touching.Keys.OrderBy(cell => cell.Q).ThenBy(cell => cell.R).ToList();
                var weights = frontier.ToDictionary(cell => cell,
                    cell => Math.Pow(touching[cell], power) * mask.Weight(cell));
                var next = rng.PickWeighted(frontier, cell => weights[cell]);
                cells.Add(next);
                taken.Add(next);
            }

            return cells;
        }

        /// <summary>Gives an enemy island its behavior, its garrison and its structures.</summary>
        private static void Settle(KindIsland island, EnemyRules rules, IslandSpec raid, Rng rng)
        {
            island.Behavior = rules.Behavior switch
            {
                EnemyBehaviorMode.Approach => IslandBehavior.Approach,
                EnemyBehaviorMode.Drift => IslandBehavior.Drift,
                _ => raid.Behavior
            };

            if (rules.GarrisonByTier)
                island.Garrison.AddRange(raid.Garrison.Select(enemy => enemy.Key));
            else
                foreach (var monster in EnemyRules.Monsters)
                    if (rules.Garrison.TryGetValue(monster.Key, out var amount) && amount > 0)
                        island.Garrison.AddRange(Enumerable.Repeat(monster.Key, amount));

            // Nests go where the most land is around, towers where the least is.
            var cells = new HashSet<Axial>(island.Hexes.Select(hex => hex.Axial));
            var land = island.Hexes.ToDictionary(hex => hex.Id,
                hex => HexMath.Neighbors(hex.Q, hex.R).Count(cells.Contains));
            var free = island.Hexes.Where(hex => !hex.Building.HasValue).ToList();
            Raise(EnemyStructureKind.Nest, rules.Nests, 1);
            Raise(EnemyStructureKind.Tower, rules.Towers, -1);

            void Raise(EnemyStructureKind kind, int count, int sign)
            {
                for (var index = 0; index < count && free.Count > 0; index += 1)
                {
                    var best = free.Max(candidate => land[candidate.Id] * sign);
                    var place = rng.Pick(free.Where(candidate => land[candidate.Id] * sign == best).ToList());
                    free.Remove(place);
                    island.Structures.Add(new EnemyStructure { Kind = kind, HexId = place.Id });
                }
            }
        }
    }
}
