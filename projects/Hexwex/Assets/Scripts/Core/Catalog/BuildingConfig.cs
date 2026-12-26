using System;
using System.Collections.Generic;
using Hexwex.Core.Common;
using Hexwex.Core.Model;

namespace Hexwex.Core.Catalog
{
    /// <summary>
    ///     A config version of the Ostrov editor (<c>javascript/ostrov-config</c>,
    ///     <c>data/configs/&lt;n&gt;.json</c>), as far as the buildings go.
    ///
    ///     A building there has the biomes that can host it and a work shift: five equally
    ///     likely outcomes, from <c>terrible</c> to <c>excellent</c>. Each production row
    ///     gives a resource on its biomes (<c>null</c> is every biome of the building), and
    ///     the contamination is a number per outcome. Here an outcome becomes a face: the
    ///     row's amount for that outcome, with the outcome's contamination as toxicity.
    ///     A building without production rolls no die.
    /// </summary>
    public sealed class BuildingConfig
    {
        public const string Format = "ostrov-links";

        /// <summary>The outcomes of a shift, from the worst to the best: the faces of the die in this order.</summary>
        public static readonly string[] Outcomes = { "terrible", "bad", "normal", "good", "excellent" };

        public readonly List<Entry> Buildings = new();

        /// <summary>The tree of the building bar, or <c>null</c> when the config has none.</summary>
        public List<BuildingGroup> Groups;

        public int Version;

        /// <summary>What the file holds and the game cannot use, one line each.</summary>
        public readonly List<string> Warnings = new();

        /// <summary>The resource of the config, or <c>null</c> when the game has no such resource yet.</summary>
        public static ResourceId? ResourceOf(string id)
        {
            switch (id)
            {
                case "food": return ResourceId.Food;
                case "stone": return ResourceId.Stone;
                case "wood": return ResourceId.Wood;
                case "population": return ResourceId.Population;
                // The game calls the mechanisms hammers.
                case "mechanisms": return ResourceId.Hammers;
                case "science": return ResourceId.Science;
                case "mana": return ResourceId.Mana;
                default: return null;
            }
        }

        /// <summary><c>polar_desert</c> → <see cref="BiomeId.PolarDesert" />.</summary>
        public static BiomeId? BiomeOf(string id)
        {
            if (string.IsNullOrEmpty(id)) return null;

            return Enum.TryParse(id.Replace("_", ""), true, out BiomeId biome) && Enum.IsDefined(typeof(BiomeId), biome)
                ? biome
                : null;
        }

        /// <summary>Reads a config file. Throws <see cref="FormatException" /> on a file that is not a config.</summary>
        public static BuildingConfig Parse(string json)
        {
            if (!(Json.Parse(json) is Dictionary<string, object> root) || !Equals(Get(root, "format"), Format))
                throw new FormatException("The config must be an object with \"format\": \"" + Format + "\".");

            var config = new BuildingConfig { Version = (int)(Get(root, "configTemplateVersion") as double? ?? 0) };
            if (!(Get(root, "buildings") is List<object> buildings))
                throw new FormatException("The config has no \"buildings\" array.");

            for (var index = 0; index < buildings.Count; index += 1)
                config.ReadBuilding(buildings[index], "buildings[" + index + "]");

            if (Get(root, "catalog") is Dictionary<string, object> catalog && Get(catalog, "groups") is List<object> groups)
                config.ReadGroups(groups);

            return config;
        }

        /// <summary>Lays the config over the buildings of the code. What it cannot use goes to <paramref name="warnings" />.</summary>
        public void ApplyTo(IReadOnlyList<Building> buildings, List<string> warnings)
        {
            warnings.AddRange(Warnings);
            var byKey = new Dictionary<string, Building>();
            foreach (var building in buildings) byKey[building.Key] = building;

            foreach (var entry in Buildings)
            {
                if (!byKey.TryGetValue(entry.Key, out var building))
                {
                    warnings.Add(entry.Key + ": the game has no such building yet; add it to BuildingId.");
                    continue;
                }

                // A building the code gives a die and the config does not keeps its die,
                // so its resource does not vanish from the game.
                if (entry.Production.Count == 0 && building.HasDie && !building.Mock)
                {
                    warnings.Add(entry.Key + ": the config gives it no work shift; it keeps the die of the code.");
                    continue;
                }

                building.Biomes.Clear();
                building.Dice.Clear();
                building.BiomeFaceIndex.Clear();
                foreach (var biome in entry.Biomes) building.Biomes.Add(biome);

                ResourceId? yields = null;
                foreach (var biome in entry.Biomes)
                {
                    var faces = new List<Face>();
                    foreach (var row in entry.Production)
                    {
                        if (row.Biomes != null && !row.Biomes.Contains(biome)) continue;

                        for (var outcome = 0; outcome < Outcomes.Length; outcome += 1)
                            faces.Add(new Face(row.Resource, row.Values[outcome], entry.Contamination[outcome]));
                        yields ??= row.Resource;
                    }

                    if (faces.Count > 0) building.Dice[biome] = faces.ToArray();
                }

                if (entry.Production.Count > 0) building.Yields = yields ?? entry.Production[0].Resource;
                else if (building.Mock) building.Yields = null;
            }
        }

        private void ReadBuilding(object value, string where)
        {
            if (!(value is Dictionary<string, object> item) || !(Get(item, "id") is string key) || key.Length == 0)
            {
                Warnings.Add(where + ": a building needs an \"id\".");
                return;
            }

            var entry = new Entry { Key = key, Biomes = ReadBiomes(Get(item, "validBiomesForBuilding"), key) ?? new List<BiomeId>() };
            entry.Contamination = ReadOutcomes(Get(item, "contamination"), key + ".contamination");

            if (Get(item, "production") is List<object> rows)
                for (var index = 0; index < rows.Count; index += 1)
                {
                    var rowWhere = key + ".production[" + index + "]";
                    if (!(rows[index] is Dictionary<string, object> row)) continue;

                    var resourceId = Get(row, "resourceId") as string;
                    var resource = ResourceOf(resourceId);
                    if (resource == null)
                    {
                        Warnings.Add(rowWhere + ": the game has no resource \"" + resourceId + "\"; the row is left out.");
                        continue;
                    }

                    entry.Production.Add(new Row
                    {
                        Resource = resource.Value,
                        Biomes = Get(row, "biomes") == null ? null : ReadBiomes(Get(row, "biomes"), rowWhere),
                        Values = ReadOutcomes(Get(row, "values"), rowWhere + ".values")
                    });
                }

            Buildings.Add(entry);
        }

        private void ReadGroups(List<object> groups)
        {
            Groups = new List<BuildingGroup>();
            foreach (var value in groups)
            {
                if (!(value is Dictionary<string, object> item) || !(Get(item, "id") is string id)) continue;

                var group = new BuildingGroup
                {
                    Id = id,
                    Parent = Get(item, "parent") as string,
                    FallbackLabel = Get(item, "label") as string
                };
                if (Get(item, "buildings") is List<object> keys)
                    foreach (var key in keys)
                        if (key is string text && TryBuildingId(text, out var buildingId))
                            group.Buildings.Add(buildingId);
                        else
                            Warnings.Add("catalog.groups." + id + ": no building \"" + key + "\".");

                Groups.Add(group);
            }
        }

        private List<BiomeId> ReadBiomes(object value, string where)
        {
            if (!(value is List<object> list))
            {
                Warnings.Add(where + ": the biomes must be an array.");
                return null;
            }

            var biomes = new List<BiomeId>();
            foreach (var item in list)
            {
                var biome = BiomeOf(item as string);
                if (biome == null) Warnings.Add(where + ": no biome \"" + item + "\".");
                else if (!biomes.Contains(biome.Value)) biomes.Add(biome.Value);
            }

            return biomes;
        }

        /// <summary>One whole number from 0 per outcome. A missing or broken number counts as 0.</summary>
        private int[] ReadOutcomes(object value, string where)
        {
            var result = new int[Outcomes.Length];
            if (!(value is Dictionary<string, object> map))
            {
                if (value != null) Warnings.Add(where + ": needs a number per outcome.");
                return result;
            }

            for (var index = 0; index < Outcomes.Length; index += 1)
                if (Get(map, Outcomes[index]) is double number && number >= 0)
                    result[index] = (int)Math.Round(number);
                else
                    Warnings.Add(where + "." + Outcomes[index] + ": needs a whole number from 0.");

            return result;
        }

        /// <summary><c>masons_guild</c> → <see cref="BuildingId.MasonsGuild" />.</summary>
        private static bool TryBuildingId(string key, out BuildingId id)
        {
            return Enum.TryParse(key.Replace("_", ""), true, out id) && Enum.IsDefined(typeof(BuildingId), id);
        }

        private static object Get(Dictionary<string, object> map, string key)
        {
            return map.TryGetValue(key, out var value) ? value : null;
        }

        /// <summary>One building of the config.</summary>
        public sealed class Entry
        {
            public List<BiomeId> Biomes;
            public int[] Contamination;
            public string Key;
            public readonly List<Row> Production = new();
        }

        /// <summary>One production row of a work shift.</summary>
        public sealed class Row
        {
            /// <summary>The biomes the row works on, or <c>null</c> for every biome of the building.</summary>
            public List<BiomeId> Biomes;

            public ResourceId Resource;
            public int[] Values;
        }
    }
}
