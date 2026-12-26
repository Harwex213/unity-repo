using System;
using System.Collections.Generic;
using Hexwex.Core.Catalog;
using Hexwex.Core.Common;

namespace Hexwex.Core.Battle
{
    /// <summary>
    ///     The <c>combat</c> part of an Ostrov config: the stats of the units and the
    ///     creatures. The editor keeps whole numbers: 100 is one hex step, for the reach
    ///     and for the speed per second, and the attack speed is hits per minute. Here
    ///     they become the units of <see cref="Combatant" />: hex steps and seconds.
    /// </summary>
    public sealed class UnitConfig
    {
        /// <summary>One hex step in the numbers of the editor.</summary>
        public const double HexStep = 100;

        public readonly List<Entry> Units = new();

        /// <summary>What the file holds and the game cannot use, one line each.</summary>
        public readonly List<string> Warnings = new();

        /// <summary>
        ///     Reads the units of a config file. Returns <c>null</c> when the config has no
        ///     <c>combat</c>. Throws <see cref="FormatException" /> on a file that is not a config.
        /// </summary>
        public static UnitConfig Parse(string json)
        {
            if (!(Json.Parse(json) is Dictionary<string, object> root) ||
                !Equals(Get(root, "format"), BuildingConfig.Format))
                throw new FormatException("The config must be an object with \"format\": \"" + BuildingConfig.Format +
                                          "\".");

            if (!(Get(root, "combat") is Dictionary<string, object> combat)) return null;

            if (!(Get(combat, "units") is List<object> rows))
                throw new FormatException("The config has no \"combat.units\" array.");

            var config = new UnitConfig();
            for (var index = 0; index < rows.Count; index += 1)
                if (rows[index] is Dictionary<string, object> row && Get(row, "id") is string key && key.Length > 0)
                    config.Units.Add(new Entry
                    {
                        Key = key,
                        Hp = config.Read(row, key, "hp", 1),
                        Damage = config.Read(row, key, "damage", 0),
                        AttackSpeed = config.Read(row, key, "attackSpeed", 1),
                        Range = config.Read(row, key, "range", 1),
                        Speed = config.Read(row, key, "speed", 0),
                        Movement = Get(row, "movement") as string
                    });
                else
                    config.Warnings.Add("combat.units[" + index + "]: a unit needs an \"id\".");

            return config;
        }

        /// <summary>
        ///     Lays the stats over the units of the code. A stat that is missing or broken
        ///     keeps the number of the code. What it cannot use goes to <paramref name="warnings" />.
        /// </summary>
        public void ApplyTo(IEnumerable<Combatant> units, List<string> warnings)
        {
            warnings.AddRange(Warnings);
            var byKey = new Dictionary<string, Combatant>();
            foreach (var unit in units) byKey[unit.Key] = unit;

            var seen = new HashSet<string>();
            foreach (var entry in Units)
            {
                seen.Add(entry.Key);
                if (!byKey.TryGetValue(entry.Key, out var unit))
                {
                    warnings.Add(entry.Key + ": the game has no such unit yet; add it to Units.");
                    continue;
                }

                if (entry.Hp.HasValue) unit.Hp = JsMath.Round(entry.Hp.Value);
                if (entry.Damage.HasValue) unit.Damage = entry.Damage.Value;
                if (entry.AttackSpeed.HasValue) unit.Cooldown = 60 / entry.AttackSpeed.Value;
                if (entry.Range.HasValue) unit.Range = entry.Range.Value / HexStep;
                if (entry.Speed.HasValue) unit.Speed = entry.Speed.Value / HexStep;
                if (entry.Movement != null) unit.Flying = entry.Movement == "air";
            }

            foreach (var key in byKey.Keys)
                if (!seen.Contains(key))
                    warnings.Add(key + ": the config has no such unit; it keeps the stats of the code.");
        }

        private double? Read(Dictionary<string, object> row, string key, string stat, double min)
        {
            if (Get(row, stat) is double number && number >= min) return number;

            Warnings.Add(key + "." + stat + ": needs a number from " + min + "; the unit keeps the stat of the code.");

            return null;
        }

        private static object Get(Dictionary<string, object> map, string key)
        {
            return map.TryGetValue(key, out var value) ? value : null;
        }

        /// <summary>One unit, in the numbers of the editor. <c>null</c> is a missing or broken stat.</summary>
        public sealed class Entry
        {
            /// <summary>Hits per minute.</summary>
            public double? AttackSpeed;

            public double? Damage;
            public double? Hp;
            public string Key;

            /// <summary><c>foot</c>, <c>mount</c> or <c>air</c>.</summary>
            public string Movement;

            /// <summary>100 is one hex step.</summary>
            public double? Range;

            /// <summary>Per second, 100 is one hex step.</summary>
            public double? Speed;
        }
    }
}
