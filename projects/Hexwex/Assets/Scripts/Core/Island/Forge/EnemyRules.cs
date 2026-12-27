using System;
using System.Collections.Generic;
using System.Linq;
using Hexwex.Core.Battle;
using Hexwex.Core.Battle.Level;

namespace Hexwex.Core.Island.Forge
{
    /// <summary>The part of a recipe that only an enemy island reads.</summary>
    public sealed class EnemyRules
    {
        /// <summary>The boss lives in its lair, which the generator does not make.</summary>
        private const string BossKey = "plague_lord";

        public EnemyBehaviorMode Behavior = EnemyBehaviorMode.ByTier;

        /// <summary>The garrison monster by monster, by <see cref="Combatant.Key" />. Read when <see cref="GarrisonByTier" /> is off.</summary>
        public Dictionary<string, int> Garrison = new();

        /// <summary>Draws the garrison from the tier's monsters, as the game does.</summary>
        public bool GarrisonByTier = true;

        public int Nests;

        /// <summary>Rolls the size by the tier, as the game does. Exact biome counts win over it.</summary>
        public bool SizeByTier = true;

        /// <summary>1..<see cref="CleanupLevel.MaxTier" />.</summary>
        public int Tier = 1;

        public int Towers;

        /// <summary>The monsters a garrison can be made of.</summary>
        public static IEnumerable<Enemy> Monsters => Units.Enemies.Where(enemy => enemy.Key != BossKey);

        public static int ClampTier(int tier)
        {
            return Math.Max(1, Math.Min(CleanupLevel.MaxTier, tier));
        }

        public EnemyRules Clone()
        {
            var copy = (EnemyRules)MemberwiseClone();
            copy.Garrison = new Dictionary<string, int>(Garrison);

            return copy;
        }
    }
}
