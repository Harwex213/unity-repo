using System;
using System.Collections.Generic;
using System.Linq;
using Hexwex.Core.Catalog;
using Hexwex.Core.Common;
using Hexwex.Core.Economy;
using Hexwex.Core.Island;
using Hexwex.Core.Localization;
using Hexwex.Core.Model;

namespace Hexwex.Core.Battle.Level
{
    /// <summary>
    ///     The level of the cleanup phase (<c>core/cleanup-level.ts</c>): the player's
    ///     own island and a few enemy hex islands around it. This file only lays the
    ///     level out; <see cref="CleanupSim" /> runs it.
    ///     The raid tier sets how hard the level is. It grows every two turns, and a
    ///     cell with a heavy toxic trail adds to it: the poison draws monsters.
    /// </summary>
    public static class CleanupLevel
    {
        public static string BossLabel => Loc.T("battle.boss_lair");

        public const int MaxTier = 6;
        private const int TurnsPerTier = 2;

        /// <summary>Toxic trail worth one extra tier.</summary>
        private const int TrailPerTier = 200;

        /// <summary>Toxic trail at which the hexes of an enemy island reach full pollution.</summary>
        private const double TrailFull = 400;

        private const double MaxTrailToxicityPct = 60;
        public const int MaxEnemyHexes = 19;
        public const int MaxGarrison = 10;

        /// <summary>Monster hp and damage grow this much per turn, so late raids hit harder.</summary>
        private const double EnemyGrowthPerTurn = 0.12;

        /// <summary>How strongly an enemy island takes after the biome of its world cell.</summary>
        private const double CellBiomeWeight = 10;

        /// <summary>How much a placed neighbour pulls the next hex to the same biome.</summary>
        private const double NeighborBias = 2.6;

        /// <summary>Open water between the player's island and the nearest enemy island.</summary>
        private const double SpawnGapMin = 300;

        private const double SpawnGapSpread = 260;
        private const double SpawnGapBetween = 160;
        private const double ApproachChancePerTier = 0.2;
        private const double MaxApproachChance = 0.8;
        private const int BossGarrison = 8;

        /// <summary>
        ///     The lair does not grow with the turns, unlike a raid: the boss is a fixed
        ///     goal. A raid reaches this strength around turn 5.
        /// </summary>
        private const double BossGrowth = 1.5;

        private static readonly string[] BossGuard = { "ogre", "vampire", "witch", "zombie", "skeleton" };
        private static readonly string[] LowPool = { "wolf", "spider", "leech", "bat" };
        private static readonly string[] MidPool = { "wolf", "spider", "skeleton", "zombie", "bat", "moth" };
        private static readonly string[] HighPool = { "skeleton", "zombie", "ogre", "witch", "vampire", "moth", "bat" };

        public static int RaidTier(int turn, int toxicTrail)
        {
            var byTurn = (turn - 1) / TurnsPerTier;
            var byTrail = toxicTrail / TrailPerTier;

            return Math.Min(MaxTier, Math.Max(1, 1 + byTurn + byTrail));
        }

        /// <summary>How many hexes a raid's island has. The island generator rolls by the same rule.</summary>
        public static int RollIslandSize(int tier, Rng rng)
        {
            return Math.Min(MaxEnemyHexes, 5 + tier * 2 + rng.RandomInt(0, 3));
        }

        /// <summary>How many monsters hold a raid's island.</summary>
        public static int RollGarrisonSize(int tier, Rng rng)
        {
            return Math.Min(MaxGarrison, 2 + tier + rng.RandomInt(0, 1));
        }

        /// <summary>The monsters a raid of the tier is drawn from, by <see cref="Combatant.Key" />.</summary>
        public static IReadOnlyList<string> RaidPool(int tier)
        {
            return tier <= 1 ? LowPool : tier <= 3 ? MidPool : HighPool;
        }

        /// <summary>How likely a raid's island is to sail at the player.</summary>
        public static double ApproachChance(int tier)
        {
            return Math.Min(MaxApproachChance, ApproachChancePerTier * tier);
        }

        public static IslandExtent Extent(IReadOnlyList<CleanupHex> hexes)
        {
            double sumX = 0;
            double sumY = 0;
            var xs = new double[hexes.Count];
            var ys = new double[hexes.Count];
            for (var index = 0; index < hexes.Count; index += 1)
            {
                HexMath.HexToPixel(hexes[index].Q, hexes[index].R, HexMath.HexSize, out xs[index], out ys[index]);
                sumX += xs[index];
                sumY += ys[index];
            }

            var cx = sumX / Math.Max(1, hexes.Count);
            var cy = sumY / Math.Max(1, hexes.Count);
            double radius = 0;
            for (var index = 0; index < hexes.Count; index += 1)
                radius = Math.Max(radius, CleanupMath.Hypot(xs[index] - cx, ys[index] - cy));

            return new IslandExtent(cx, cy, radius + HexMath.HexSize);
        }

        /// <summary>
        ///     Lays the level out. The player's island sits at the world origin. Enemy
        ///     islands stand on a ring around it, spread by angle, so none overlaps another.
        /// </summary>
        public static LevelSpec Create(LevelSetup setup, Rng rng)
        {
            var isBoss = setup.Boss;
            var tier = isBoss ? MaxTier : RaidTier(setup.Turn, setup.ToxicTrail);
            var growth = isBoss ? BossGrowth : 1 + (setup.Turn - 1) * EnemyGrowthPerTurn;
            var pool = isBoss ? BossGuard : RaidPool(tier);
            var ownHexes = PlayerHexes(setup.Player);
            var own = Extent(ownHexes);
            var islands = new List<IslandSpec>
            {
                new()
                {
                    Id = "player",
                    Label = setup.Player.Nickname,
                    Side = CleanupSide.Player,
                    Behavior = IslandBehavior.Player,
                    Hexes = ownHexes,
                    X = -own.Cx,
                    Y = -own.Cy
                }
            };

            var rings = new List<double[]> { new[] { 0.0, 0.0, own.Radius } };
            var startAngle = rng.Next() * Math.PI * 2;
            var count = isBoss ? 1 : Math.Max(0, setup.IslandCount);

            for (var index = 0; index < count; index += 1)
            {
                var size = isBoss ? MaxEnemyHexes : RollIslandSize(tier, rng);
                var hexes = GrowEnemyHexes(rng, size, setup.CellBiome, setup.ToxicTrail);
                var extent = Extent(hexes);
                var garrisonSize = isBoss ? BossGarrison : RollGarrisonSize(tier, rng);
                var garrison = new List<Enemy>();
                // The boss stands first, so it takes the island's first node.
                if (isBoss) garrison.Add(Units.GetEnemy("plague_lord"));

                for (var guard = 0; guard < garrisonSize; guard += 1) garrison.Add(Units.GetEnemy(rng.Pick(pool)));

                var angle = startAngle + (double)index / count * Math.PI * 2 + (rng.Next() - 0.5) * 0.5;
                var distance = own.Radius + extent.Radius + SpawnGapMin + rng.Next() * SpawnGapSpread;
                var x = Math.Cos(angle) * distance;
                var y = Math.Sin(angle) * distance;

                // Pushes the island outwards until it clears every island placed before it.
                while (rings.Any(ring =>
                           CleanupMath.Hypot(ring[0] - x, ring[1] - y) < ring[2] + extent.Radius + SpawnGapBetween))
                {
                    distance += HexMath.HexSize;
                    x = Math.Cos(angle) * distance;
                    y = Math.Sin(angle) * distance;
                }

                rings.Add(new[] { x, y, extent.Radius });

                var approachChance = ApproachChance(tier);

                islands.Add(new IslandSpec
                {
                    Id = "enemy-" + index,
                    Label = isBoss ? BossLabel : Loc.F("battle.enemy_island", index + 1),
                    Side = CleanupSide.Enemy,
                    // The lair does not sail: the player has to come to it.
                    Behavior = !isBoss && rng.Next() < approachChance ? IslandBehavior.Approach : IslandBehavior.Drift,
                    Hexes = hexes,
                    X = x - extent.Cx,
                    Y = y - extent.Cy,
                    Garrison = garrison
                });
            }

            return new LevelSpec
            {
                Tier = tier,
                Growth = growth,
                Islands = islands,
                Roster = setup.Roster,
                Mana = setup.Player.Resources[ResourceId.Mana]
            };
        }

        /// <summary>
        ///     Adds the hexes that joined in battle at exactly their battle coordinates.
        ///     A hex id that is somehow already taken is skipped, never moved.
        /// </summary>
        public static void JoinAnnexed(Player player, IEnumerable<AnnexedHex> gains)
        {
            var taken = new HashSet<string>(player.Hexes.Select(hex => hex.Id));

            foreach (var gain in gains)
            {
                var id = HexMath.HexId(gain.Q, gain.R);
                if (taken.Add(id))
                    player.Hexes.Add(new HexTile
                        { Id = id, Q = gain.Q, R = gain.R, Biome = gain.Biome, Toxicity = gain.Toxicity });
            }
        }

        private static List<CleanupHex> PlayerHexes(Player player)
        {
            var hexes = new List<CleanupHex>();
            foreach (var hex in player.Hexes)
            {
                var hasStructure = StructureHp.TryGet(player, hex, out _, out var hp, out var max);

                hexes.Add(new CleanupHex
                {
                    Id = hex.Id,
                    Q = hex.Q,
                    R = hex.R,
                    Biome = hex.Biome,
                    Building = hex.Building,
                    Stronghold = hex.Id == player.StrongholdHexId,
                    Toxicity = hex.Toxicity,
                    Dead = Tax.IsDead(hex),
                    Hp = hasStructure ? hp : 0,
                    MaxHp = hasStructure ? max : 0
                });
            }

            return hexes;
        }

        /// <summary>
        ///     Grows an enemy island as a compact blob. A free cell with more placed
        ///     neighbours is more likely to be taken, so the island has few thin arms.
        /// </summary>
        private static List<CleanupHex> GrowEnemyHexes(Rng rng, int size, BiomeId cellBiome, int trail)
        {
            var placed = new List<CleanupHex>();
            var byCell = new Dictionary<Axial, CleanupHex>();
            var trailToxicity = Math.Min(trail, TrailFull) / TrailFull * MaxTrailToxicityPct;

            void Place(int q, int r)
            {
                var same = new int[Biomes.All.Count];
                foreach (var cell in HexMath.Neighbors(q, r))
                    if (byCell.TryGetValue(cell, out var neighbor))
                        same[(int)neighbor.Biome] += 1;

                // The draws keep the prototype's order: toxicity, then the biome.
                var toxicity = JsMath.Round(Math.Min(90, Math.Max(0, trailToxicity + rng.Next() * 18)));
                var biome = rng.PickWeighted(Biomes.All, candidate =>
                {
                    var weight = candidate.Id == cellBiome ? CellBiomeWeight : 1;

                    return weight * (1 + NeighborBias * same[(int)candidate.Id]);
                }).Id;

                var hex = new CleanupHex
                {
                    Id = HexMath.HexId(q, r),
                    Q = q,
                    R = r,
                    Biome = biome,
                    Toxicity = toxicity,
                    Dead = Tax.IsDead(new HexTile { Toxicity = toxicity })
                };
                placed.Add(hex);
                byCell[new Axial(q, r)] = hex;
            }

            Place(0, 0);

            while (placed.Count < size)
            {
                // The frontier keeps the order in which its cells were first seen.
                var frontier = new List<Axial>();
                var weights = new Dictionary<Axial, int>();

                foreach (var hex in placed)
                foreach (var cell in HexMath.Neighbors(hex.Q, hex.R))
                {
                    if (byCell.ContainsKey(cell)) continue;

                    if (!weights.ContainsKey(cell))
                    {
                        frontier.Add(cell);
                        weights[cell] = 0;
                    }

                    weights[cell] += 1;
                }

                var next = rng.PickWeighted(frontier, cell => (double)weights[cell] * weights[cell]);
                Place(next.Q, next.R);
            }

            return placed;
        }
    }
}