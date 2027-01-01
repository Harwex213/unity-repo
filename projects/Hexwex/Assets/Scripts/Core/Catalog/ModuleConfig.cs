using System;
using System.Collections.Generic;
using Hexwex.Core.Battle;
using Hexwex.Core.Common;
using Hexwex.Core.Model;

namespace Hexwex.Core.Catalog
{
    /// <summary>
    ///     The numbers of the modules: <c>Resources/Config/modules.json</c>. It is a file of its
    ///     own, because the import of the Ostrov config overwrites <c>buildings.json</c>, and that
    ///     config has no modules yet. It speaks the same language: the ids are in snake_case,
    ///     <c>mechanisms</c> are the hammers, 100 of range is one hex step, and the attack speed
    ///     is shots per minute.
    /// </summary>
    public sealed class ModuleConfig
    {
        public const string Format = "hexwex-modules";

        public readonly List<BuildingModule> Modules = new();

        /// <summary>What the file holds and the game cannot use, one line each.</summary>
        public readonly List<string> Warnings = new();

        public int DisperseCost;
        public int SlotsPerBuilding;
        public double WildChance;

        /// <summary>Reads the file. Throws <see cref="FormatException" /> on a file that is not a module config.</summary>
        public static ModuleConfig Parse(string json)
        {
            if (!(Json.Parse(json) is Dictionary<string, object> root) || !Equals(Get(root, "format"), Format))
                throw new FormatException("The config must be an object with \"format\": \"" + Format + "\".");

            if (!(Get(root, "modules") is List<object> rows))
                throw new FormatException("The config has no \"modules\" array.");

            var config = new ModuleConfig();
            config.SlotsPerBuilding = config.ReadInt(root, "slotsPerBuilding", "config");
            config.DisperseCost = config.ReadInt(root, "disperseCost", "config");
            config.WildChance = config.ReadNumber(root, "wildChance", "config");
            for (var index = 0; index < rows.Count; index += 1) config.ReadModule(rows[index], "modules[" + index + "]");

            return config;
        }

        private void ReadModule(object value, string where)
        {
            if (!(value is Dictionary<string, object> row) || !TryId(Get(row, "id"), out ModuleId id))
            {
                Warnings.Add(where + ": the game has no such module.");
                return;
            }

            where = Get(row, "id") as string;
            if (Modules.Exists(other => other.Id == id))
            {
                Warnings.Add(where + ": is listed twice; the first one stands.");
                return;
            }

            var module = new BuildingModule(id)
            {
                Wild = Equals(Get(row, "wild"), true),
                Contamination = ReadInt(row, "contamination", where),
                Synergy = ReadInt(row, "synergy", where),
                Attack = ReadAttack(row, "attack", where, true),
                Mine = ReadAttack(row, "mine", where, false)
            };

            if (Get(row, "cost") is Dictionary<string, object> cost)
                module.Cost = new BuildCost(ReadInt(cost, "stone", where), ReadInt(cost, "wood", where),
                    ReadInt(cost, "mechanisms", where));

            if (Get(row, "income") is Dictionary<string, object> income)
                foreach (var key in income.Keys)
                {
                    var resource = BuildingConfig.ResourceOf(key);
                    var amount = ReadInt(income, key, where);
                    if (resource == null)
                        Warnings.Add(where + ": the game has no resource \"" + key + "\"; the income is left out.");
                    else if (amount > 0) module.Income.Add(new AlwaysYield(resource.Value, amount));
                }

            foreach (var building in ReadBuildings(row, "requires", where)) module.Requires.Add(building);
            foreach (var building in ReadBuildings(row, "notIn", where)) module.NotIn.Add(building);

            Modules.Add(module);
        }

        private ModuleAttack ReadAttack(Dictionary<string, object> row, string key, string where, bool repeats)
        {
            if (!(Get(row, key) is Dictionary<string, object> map)) return null;

            var damage = ReadNumber(map, "damage", where + "." + key);
            var range = ReadNumber(map, "range", where + "." + key) / UnitConfig.HexStep;
            var speed = repeats ? ReadNumber(map, "attackSpeed", where + "." + key) : 0;
            if (damage > 0 && range > 0 && (!repeats || speed > 0))
                return new ModuleAttack(damage, range, repeats ? 60 / speed : 0);

            Warnings.Add(where + "." + key + ": needs numbers above 0; it is left out.");

            return null;
        }

        private List<BuildingId> ReadBuildings(Dictionary<string, object> row, string key, string where)
        {
            var buildings = new List<BuildingId>();
            if (!(Get(row, key) is List<object> list)) return buildings;

            foreach (var item in list)
                if (TryId(item, out BuildingId id)) buildings.Add(id);
                else Warnings.Add(where + "." + key + ": no building \"" + item + "\".");

            return buildings;
        }

        private int ReadInt(Dictionary<string, object> map, string key, string where)
        {
            return JsMath.Round(ReadNumber(map, key, where));
        }

        /// <summary>A number from 0. A missing one is 0; a broken one is 0 with a warning.</summary>
        private double ReadNumber(Dictionary<string, object> map, string key, string where)
        {
            var value = Get(map, key);
            if (value == null) return 0;

            if (value is double number && number >= 0) return number;

            Warnings.Add(where + "." + key + ": needs a number from 0.");

            return 0;
        }

        /// <summary><c>saw_frame</c> → <see cref="ModuleId.SawFrame" />.</summary>
        private static bool TryId<T>(object value, out T id) where T : struct
        {
            id = default;

            return value is string key && Enum.TryParse(key.Replace("_", ""), true, out id) &&
                   Enum.IsDefined(typeof(T), id);
        }

        private static object Get(Dictionary<string, object> map, string key)
        {
            return map.TryGetValue(key, out var value) ? value : null;
        }
    }
}
