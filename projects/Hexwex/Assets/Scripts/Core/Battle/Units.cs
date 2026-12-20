using System;
using System.Collections.Generic;
using System.Linq;
using Hexwex.Core.Island;
using Hexwex.Core.Model;

namespace Hexwex.Core.Battle
{
    /// <summary>
    ///     The rosters of the spec (<c>core/units.ts</c>). Melee, ranged, cavalry and
    ///     air are the player's; the ten creatures are what sits on an uncleared
    ///     island.
    ///     The spec writes the cavalry list with the same four names as the ranged
    ///     one. That is kept as written: the ids differ, the labels say which is which.
    ///
    ///     The stats here are the prototype's. <see cref="Install" /> lays the stats of the
    ///     Ostrov config over them. The class, the upkeep and the projectile stay.
    /// </summary>
    public static class Units
    {
        /// <summary>The one unit the stronghold recruits.</summary>
        public const string ArmyUnit = "militia";

        public static IReadOnlyList<Unit> All { get; private set; } = CreateUnits();

        public static IReadOnlyList<Enemy> Enemies { get; private set; } = CreateEnemies();

        /// <summary>What the installed config could not use. Empty for the defaults.</summary>
        public static IReadOnlyList<string> Warnings { get; private set; } = Array.Empty<string>();

        /// <summary>Lays a config over the prototype's stats. A <c>null</c> config brings the defaults back.</summary>
        public static void Install(UnitConfig config)
        {
            var units = CreateUnits();
            var enemies = CreateEnemies();
            var warnings = new List<string>();
            config?.ApplyTo(units.Cast<Combatant>().Concat(enemies), warnings);

            All = units;
            Enemies = enemies;
            Warnings = warnings;
        }

        /* The tables are wide on purpose: one row is one unit, so rows compare at a glance. */
        private static Unit[] CreateUnits() => new[]
        {
            Melee("militia", "militia", 30, 6, 1, 1.1, 1),
            Melee("spearman", "spearman", 42, 8, 0.9, 1.1, 1),
            Melee("swordsman", "swordsman", 60, 12, 0.9, 1.1, 2),
            Melee("halberdier", "halberdier", 74, 17, 1.1, 1, 2),
            Melee("knight", "knight", 110, 22, 1, 1.2, 3),
            Ranged("slinger", "slinger", UnitClass.Ranged, 24, 5, 1.1, 2.2, 1, 1, Projectile.Stone),
            Ranged("archer", "archer", UnitClass.Ranged, 28, 7, 1.2, 3, 1, 1, Projectile.Arrow),
            Ranged("longbowman", "longbowman", UnitClass.Ranged, 32, 10, 1.4, 4, 0.95, 2,
                Projectile.Arrow),
            Ranged("musketeer", "musketeer", UnitClass.Ranged, 36, 19, 2.2, 3.5, 0.9, 3, Projectile.Bullet),
            Ranged("cavalry_slinger", "cavalry", UnitClass.Cavalry, 44, 6, 1.1, 2.2, 2, 2,
                Projectile.Stone),
            Ranged("cavalry_archer", "cavalry", UnitClass.Cavalry, 50, 8, 1.2, 3, 2, 2,
                Projectile.Arrow),
            Ranged("cavalry_longbowman", "cavalry", UnitClass.Cavalry, 56, 11, 1.4, 4,
                1.9, 3, Projectile.Arrow),
            Ranged("cavalry_musketeer", "cavalry", UnitClass.Cavalry, 62, 20, 2.2, 3.5, 1.9, 4,
                Projectile.Bullet),
            Air("crow", "crow", 26, 6, 0.8, 2.6, 1),
            Air("great_eagle", "great-eagle", 54, 12, 0.9, 2.8, 3),
            Air("griffin", "griffin", 96, 20, 1, 2.5, 4)
        };

        private static Enemy[] CreateEnemies() => new[]
        {
            Foe("wolf", "wolf", 32, 7, 0.8, 1.6),
            Foe("spider", "spider", 26, 6, 0.8, 1.3),
            Foe("leech", "leech", 40, 5, 0.7, 0.7),
            Foe("skeleton", "skeleton", 44, 9, 1, 1),
            Foe("zombie", "zombie", 62, 9, 1.2, 0.6),
            Foe("ogre", "ogre", 120, 24, 1.6, 0.8),
            Foe("witch", "witch", 46, 12, 1.6, 0.9, 3, false, Projectile.Hex),
            Foe("vampire", "vampire", 88, 16, 0.9, 1.4),
            Foe("moth", "moth", 30, 7, 0.9, 2.2, 1, true),
            Foe("bat", "bat", 24, 5, 0.7, 2.6, 1, true),
            // The boss. It only lives in its lair on the world map.
            Foe("plague_lord", "boss", 450, 20, 1.5, 0.55, 2.5, false, Projectile.Hex)
        };

        public static Unit Get(string key)
        {
            foreach (var unit in All)
                if (unit.Key == key)
                    return unit;

            throw new ArgumentException("Unknown unit: " + key);
        }

        public static Enemy GetEnemy(string key)
        {
            foreach (var enemy in Enemies)
                if (enemy.Key == key)
                    return enemy;

            throw new ArgumentException("Unknown enemy: " + key);
        }

        /// <summary>
        ///     Who goes to the clearing phase. The spec never names a military building,
        ///     so the player sends people to the army (<see cref="Player.Army" />, see
        ///     <see cref="Population" />). The stronghold recruits only militia: one
        ///     person is one militiaman, so the whole army is always fielded.
        /// </summary>
        public static List<Unit> BuildRoster(int armyPeople)
        {
            var militia = Get(ArmyUnit);
            var roster = new List<Unit>();
            for (var index = 0; index < armyPeople; index += 1) roster.Add(militia);

            return roster;
        }

        private static Unit Melee(string key, string icon, int hp, double damage, double cooldown,
            double speed, int upkeep)
        {
            return new Unit
            {
                Key = key, Icon = icon, Class = UnitClass.Melee, Hp = hp, Damage = damage,
                Cooldown = cooldown, Speed = speed, Upkeep = upkeep
            };
        }

        private static Unit Ranged(string key, string icon, UnitClass unitClass, int hp, double damage,
            double cooldown, double range, double speed, int upkeep, Projectile projectile)
        {
            return new Unit
            {
                Key = key, Icon = icon, Class = unitClass, Hp = hp, Damage = damage, Cooldown = cooldown,
                Range = range, Speed = speed, Upkeep = upkeep, Projectile = projectile
            };
        }

        private static Unit Air(string key, string icon, int hp, double damage, double cooldown,
            double speed, int upkeep)
        {
            return new Unit
            {
                Key = key, Icon = icon, Class = UnitClass.Air, Hp = hp, Damage = damage,
                Cooldown = cooldown, Speed = speed, Upkeep = upkeep, Flying = true
            };
        }

        private static Enemy Foe(string key, string icon, int hp, double damage, double cooldown,
            double speed, double range = 1, bool flying = false, Projectile projectile = Projectile.None)
        {
            return new Enemy
            {
                Key = key, Icon = icon, Hp = hp, Damage = damage, Cooldown = cooldown, Speed = speed,
                Range = range, Flying = flying, Projectile = projectile
            };
        }
    }
}