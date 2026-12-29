using System;
using System.Collections.Generic;
using System.Linq;
using Hexwex.Core.Battle;
using Hexwex.Core.Battle.Level;
using Hexwex.Core.Catalog;
using Hexwex.Core.Common;
using Hexwex.Core.Model;

namespace Hexwex.Dev.Islands
{
    /// <summary>
    ///     The game's rules for a raid of a tier. They are not written down here: the
    ///     game is asked to lay out a level, and its enemy island is read. When the
    ///     balance of <see cref="CleanupLevel" /> changes, the generator follows.
    /// </summary>
    public static class RaidRules
    {
        /// <summary>Levels laid out to learn what a tier can bring. Enough to meet its rarest monster.</summary>
        private const int Samples = 300;

        /// <summary>The turn past which the tier surely grows no more.</summary>
        private const int LateTurn = 1000;

        private static readonly Dictionary<int, Limits> Known = new();

        public static int MaxTier { get; } = CleanupLevel.RaidTier(LateTurn, 0);

        public static int ClampTier(int tier)
        {
            return Math.Max(1, Math.Min(MaxTier, tier));
        }

        /// <summary>One enemy island as the game would send it.</summary>
        public static IslandSpec Roll(int tier, Rng rng)
        {
            var turn = 1;
            while (turn < LateTurn && CleanupLevel.RaidTier(turn, 0) < ClampTier(tier)) turn += 1;

            var player = new Player
            {
                Id = "raid", Nickname = "", Hexes = { new HexTile { Id = HexMath.HexId(0, 0) } },
                Resources = ResourceTable.CreateStartingPool()
            };
            var level = CleanupLevel.Create(new LevelSetup
            {
                Player = player, Turn = turn, IslandCount = 1, CellBiome = BiomeId.Grassland, Roster = new List<Unit>()
            }, rng);

            return level.Islands.Single(island => island.Side == CleanupSide.Enemy);
        }

        /// <summary>What a raid of the tier can bring.</summary>
        public static Limits Of(int tier)
        {
            tier = ClampTier(tier);
            if (Known.TryGetValue(tier, out var limits)) return limits;

            var rng = Rng.FromText("raid-rules:" + tier);
            var raids = Enumerable.Range(0, Samples).Select(_ => Roll(tier, rng)).ToList();
            limits = new Limits
            {
                Monsters = EnemyRules.Monsters.Select(monster => monster.Key)
                    .Where(key => raids.Exists(raid => raid.Garrison.Exists(enemy => enemy.Key == key))).ToList(),
                MaxHexes = raids.Max(raid => raid.Hexes.Count),
                MaxGarrison = raids.Max(raid => raid.Garrison.Count)
            };
            Known[tier] = limits;

            return limits;
        }

        public sealed class Limits
        {
            public int MaxGarrison;
            public int MaxHexes;

            /// <summary>The monsters a raid can bring, by <see cref="Combatant.Key" />.</summary>
            public List<string> Monsters;
        }
    }
}
