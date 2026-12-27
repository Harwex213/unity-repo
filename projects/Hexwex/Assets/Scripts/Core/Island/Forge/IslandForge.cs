using System;
using System.Collections.Generic;
using System.Linq;
using Hexwex.Core.Battle.Level;
using Hexwex.Core.Catalog;
using Hexwex.Core.Common;
using Hexwex.Core.Economy;
using Hexwex.Core.Localization;
using Hexwex.Core.Model;
using Hexwex.Core.Session;

namespace Hexwex.Core.Island.Forge
{
    /// <summary>
    ///     Grows sets of islands to order, for the island generator. An island grows
    ///     in two steps: first its outline, one hex at a time from the middle out,
    ///     then its biomes, which are dealt out in the amounts asked for and laid in
    ///     regions or scattered. Everything is seeded from the spec, so the same spec
    ///     always grows the same islands.
    /// </summary>
    public static class IslandForge
    {
        public static List<ForgedIsland> Generate(IslandSetSpec spec)
        {
            var islands = new List<ForgedIsland>();
            var seed = string.IsNullOrWhiteSpace(spec.Seed) ? GameSession.DefaultNickname : spec.Seed.Trim();
            for (var type = 0; type < spec.Recipes.Count; type += 1)
            {
                var recipe = spec.Recipes[type];
                for (var number = 1; number <= Math.Max(0, recipe.Count); number += 1)
                {
                    var islandSeed = seed + ":" + type + ":" + number;
                    var island = Forge(recipe, islandSeed);
                    island.Name = (string.IsNullOrWhiteSpace(recipe.Name) ? Loc.T("island.default_name") : recipe.Name.Trim()) + " " + number;
                    islands.Add(island);
                }
            }

            return islands;
        }

        /// <summary>One island of the recipe with everything its kind has: the land, the stronghold or the monsters.</summary>
        public static ForgedIsland Forge(IslandRecipe recipe, string seed)
        {
            var island = new ForgedIsland { Kind = recipe.Kind, Recipe = recipe.Name, Seed = seed };
            var size = recipe.IslandSize;

            // The monsters draw from a generator of their own: changing them leaves the land as it is.
            var enemyRng = Rng.FromText(seed + ":enemy");
            if (recipe.Kind == IslandKind.Enemy)
            {
                island.Tier = EnemyRules.ClampTier(recipe.Enemy.Tier);
                var rolled = CleanupLevel.RollIslandSize(island.Tier, enemyRng);
                if (recipe.Enemy.SizeByTier && recipe.Mode == BiomeAmountMode.Share) size = rolled;
            }

            island.Hexes = Grow(recipe, size, Rng.FromText(seed), out var stronghold);

            if (recipe.Kind == IslandKind.Player)
            {
                island.StrongholdHexId = stronghold;
                if (recipe.StrongholdPicks.TryGetValue(seed, out var picked))
                {
                    var hex = island.Hexes.Find(candidate => candidate.Id == picked);
                    if (hex != null)
                    {
                        island.StrongholdHexId = picked;
                        hex.Building = null;
                        hex.Workers = 0;
                    }
                }
            }

            if (recipe.Kind == IslandKind.Enemy) Settle(island, recipe.Enemy, enemyRng);

            return island;
        }

        /// <summary>The land of one island of the recipe.</summary>
        public static List<HexTile> Grow(IslandRecipe recipe, Rng rng)
        {
            return Grow(recipe, recipe.IslandSize, rng, out _);
        }

        private static List<HexTile> Grow(IslandRecipe recipe, int size, Rng rng, out string strongholdHexId)
        {
            var cells = Outline(size, recipe.Compactness, rng, recipe.Shape);
            var quotas = Quotas(recipe, cells.Count);
            var biomes = Paint(cells, quotas, recipe.Clumping, rng);
            Climate.Settle(cells, biomes, recipe.Naturalness, recipe.Clumping, rng);

            strongholdHexId = null;
            var hasFairStart = recipe.Kind == IslandKind.Player && recipe.FairStart > 0;
            if (recipe.Kind == IslandKind.Player)
            {
                var stronghold = FairStart.StrongholdIndex(cells);
                strongholdHexId = HexMath.HexId(cells[stronghold].Q, cells[stronghold].R);
                if (hasFairStart) FairStart.Ensure(cells, biomes, stronghold, recipe.FairStart, quotas, rng);
            }

            var hexes = new List<HexTile>(cells.Count);
            for (var index = 0; index < cells.Count; index += 1)
                hexes.Add(new HexTile
                {
                    Id = HexMath.HexId(cells[index].Q, cells[index].R), Q = cells[index].Q, R = cells[index].R,
                    Biome = biomes[index]
                });

            if (recipe.RequireBuildable && !hasFairStart) IslandGen.EnforceRequiredGroups(hexes, rng);

            var low = Math.Max(0, Math.Min(recipe.ToxicityMin, recipe.ToxicityMax));
            var high = Math.Min(Tax.DeadToxicityPct, Math.Max(recipe.ToxicityMin, recipe.ToxicityMax));
            foreach (var hex in hexes)
            {
                hex.Toxicity = rng.RandomInt(low, high);
                if (recipe.BuildingChance > 0 && rng.Next() < recipe.BuildingChance)
                {
                    var allowed = Buildings.ForGeneratedIsland(hex.Biome)
                        .FindAll(building => building.Id != BuildingId.Converter);
                    // The stronghold's hex stays free for it.
                    if (allowed.Count > 0 && hex.Id != strongholdHexId)
                    {
                        hex.Building = rng.Pick(allowed).Id;
                        hex.Workers = Population.WorkersPerBuilding;
                    }
                }
            }

            return hexes;
        }

        /// <summary>Gives an enemy island its behavior, its structures and its garrison.</summary>
        private static void Settle(ForgedIsland island, EnemyRules rules, Rng rng)
        {
            var isApproaching = rng.Next() < CleanupLevel.ApproachChance(island.Tier);
            island.Behavior = rules.Behavior == EnemyBehaviorMode.ByTier
                ? isApproaching ? IslandBehavior.Approach : IslandBehavior.Drift
                : rules.Behavior == EnemyBehaviorMode.Approach
                    ? IslandBehavior.Approach
                    : IslandBehavior.Drift;

            if (rules.GarrisonByTier)
            {
                var pool = CleanupLevel.RaidPool(island.Tier);
                var count = CleanupLevel.RollGarrisonSize(island.Tier, rng);
                for (var index = 0; index < count; index += 1) island.Garrison.Add(rng.Pick(pool));
            }
            else
            {
                foreach (var monster in EnemyRules.Monsters)
                    if (rules.Garrison.TryGetValue(monster.Key, out var count))
                        for (var index = 0; index < count; index += 1)
                            island.Garrison.Add(monster.Key);
            }

            // Nests go where the most land is around, towers where the least is.
            var land = island.Hexes.ToDictionary(hex => hex.Id, hex => HexMath.Neighbors(hex.Q, hex.R)
                .Count(cell => island.Hexes.Exists(other => other.Axial.Equals(cell))));
            var free = island.Hexes.Where(hex => !hex.Building.HasValue).ToList();
            Raise(EnemyStructureKind.Nest, rules.Nests, 1);
            Raise(EnemyStructureKind.Tower, rules.Towers, -1);

            void Raise(EnemyStructureKind kind, int count, int sign)
            {
                for (var index = 0; index < count && free.Count > 0; index += 1)
                {
                    var best = free.Max(candidate => land[candidate.Id] * sign);
                    var hex = rng.Pick(free.Where(candidate => land[candidate.Id] * sign == best).ToList());
                    free.Remove(hex);
                    island.Structures.Add(new EnemyStructure { Kind = kind, HexId = hex.Id });
                }
            }
        }

        /// <summary>
        ///     The outline: <paramref name="size" /> connected hexes grown from the origin.
        ///     Each new hex is drawn from the free hexes that touch the island, weighted
        ///     by how many island hexes it touches raised to a power that grows with
        ///     <paramref name="compactness" />: at 0 every free hex is as likely, which
        ///     grows arms and bays; at 1 the hexes that fill a notch win, which grows a
        ///     round island. Any <paramref name="shape" /> but the blob pulls the hexes
        ///     into its figure.
        /// </summary>
        public static List<Axial> Outline(int size, double compactness, Rng rng, IslandShape shape = IslandShape.Blob)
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
                var next = rng.PickWeighted(frontier, cell => Math.Pow(touching[cell], power) * mask.Weight(cell));
                cells.Add(next);
                taken.Add(next);
            }

            return cells;
        }

        /// <summary>How many hexes of each biome an island of <paramref name="size" /> gets, by <see cref="BiomeId" />.</summary>
        public static int[] Quotas(IslandRecipe recipe, int size)
        {
            var biomeCount = Biomes.All.Count;
            var amounts = new int[biomeCount];
            for (var index = 0; index < biomeCount; index += 1)
                amounts[index] = index < recipe.Biomes.Length ? Math.Max(0, recipe.Biomes[index]) : 0;

            if (amounts.Sum() == 0) amounts = IslandRecipe.DefaultWeights();

            if (recipe.Mode == BiomeAmountMode.Count && amounts.Sum() == size) return amounts;

            // Shares, or counts that had to be cut to the size limit: the largest remainders round up.
            double total = amounts.Sum();
            var quotas = new int[biomeCount];
            var remainders = new double[biomeCount];
            for (var index = 0; index < biomeCount; index += 1)
            {
                var exact = size * amounts[index] / total;
                quotas[index] = (int)Math.Floor(exact);
                remainders[index] = exact - quotas[index];
            }

            var missing = size - quotas.Sum();
            foreach (var index in Enumerable.Range(0, biomeCount).OrderByDescending(index => remainders[index])
                         .ThenBy(index => index).Take(missing)) quotas[index] += 1;

            return quotas;
        }

        /// <summary>
        ///     Deals the biomes out over the cells. The biggest biome goes first. A
        ///     biome starts from a few seed hexes, more of them the lower
        ///     <paramref name="clumping" /> is, and grows from its seeds into the free
        ///     hexes next to it. At full clumping a biome is one region; at none every
        ///     hex of it is a seed of its own, scattered over the island.
        /// </summary>
        public static BiomeId[] Paint(List<Axial> cells, int[] quotas, double clumping, Rng rng)
        {
            clumping = Math.Max(0, Math.Min(1, clumping));
            var indexOf = new Dictionary<Axial, int>();
            for (var index = 0; index < cells.Count; index += 1) indexOf[cells[index]] = index;

            var painted = new BiomeId?[cells.Count];
            var free = Enumerable.Range(0, cells.Count).ToList();
            var order = Enumerable.Range(0, quotas.Length).Where(index => quotas[index] > 0)
                .OrderByDescending(index => quotas[index]).ThenBy(index => index).ToList();

            foreach (var biomeIndex in order)
            {
                var biome = (BiomeId)biomeIndex;
                var left = Math.Min(quotas[biomeIndex], free.Count);
                var seedsLeft = 1 + (int)Math.Round((left - 1) * (1 - clumping));
                var region = new List<int>();

                while (left > 0)
                {
                    var frontier = new List<int>();
                    foreach (var member in region)
                    foreach (var neighbor in HexMath.Neighbors(cells[member].Q, cells[member].R))
                        if (indexOf.TryGetValue(neighbor, out var candidate) && painted[candidate] == null &&
                            !frontier.Contains(candidate))
                            frontier.Add(candidate);

                    // A new seed while seeds are owed, at the rate they are owed, or when the region is walled in.
                    var isSeed = frontier.Count == 0 || (seedsLeft > 0 && rng.Next() < (double)seedsLeft / left);
                    var chosen = isSeed ? free[rng.NextIndex(free.Count)] : frontier[rng.NextIndex(frontier.Count)];
                    if (isSeed) seedsLeft = Math.Max(0, seedsLeft - 1);

                    painted[chosen] = biome;
                    free.Remove(chosen);
                    region.Add(chosen);
                    left -= 1;
                }
            }

            // Cells no quota reached (only when the quotas fall short of the cells) take the biggest biome.
            var fallback = order.Count > 0 ? (BiomeId)order[0] : BiomeId.Grassland;

            return painted.Select(biome => biome ?? fallback).ToArray();
        }
    }
}