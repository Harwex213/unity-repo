using System;
using System.Collections.Generic;
using System.IO;
using System.Linq;
using Hexwex.Core.Battle.Level;
using Hexwex.Core.Catalog;
using Hexwex.Core.Common;
using Hexwex.Core.Economy;
using Hexwex.Core.Island;
using Hexwex.Core.Island.Forge;
using Hexwex.Core.Model;
using UnityEngine;

namespace Hexwex.View.Island
{
    /// <summary>
    ///     A set of generated islands on disk, as JSON. The file keeps the settings it
    ///     was made from, so the generator can open it again and change them, and the
    ///     islands themselves, hex by hex, so the game can use them as they are.
    ///     Biomes and buildings go by their keys ("forrest", "farm"), not by number,
    ///     so a file stays readable and survives a reordering of the enums.
    ///     Version 2 added the kinds of islands: strongholds, garrisons and monster
    ///     structures. A version 1 file still opens, as plain islands.
    ///     The generator saves into <c>Assets/Resources/Islands</c> in the Editor, where
    ///     the game finds a set with <see cref="LoadResource" />; a built player saves
    ///     into its persistent data folder.
    /// </summary>
    public static class IslandSetFile
    {
        public const int Version = 2;

        /// <summary>The folder under <c>Resources</c> the sets live in.</summary>
        public const string ResourceFolder = "Islands";

        /// <summary>The folder a set is saved into: the project's Resources in the Editor, the player's data folder in a build.</summary>
        public static string Folder =>
            Application.isEditor
                ? Path.Combine(Application.dataPath, "Resources", ResourceFolder)
                : Path.Combine(Application.persistentDataPath, ResourceFolder);

        public static string ToJson(string name, IslandSetSpec spec, List<ForgedIsland> islands)
        {
            var data = new FileData
            {
                name = name,
                created = DateTime.Now.ToString("yyyy-MM-dd HH:mm"),
                settings = new SpecData { seed = spec.Seed, recipes = spec.Recipes.Select(WriteRecipe).ToList() },
                islands = islands.Select(island => new IslandData
                {
                    name = island.Name,
                    recipe = island.Recipe,
                    seed = island.Seed,
                    kind = KeyOf(island.Kind),
                    stronghold = island.StrongholdHexId ?? "",
                    tier = island.Tier,
                    behavior = island.Kind == IslandKind.Enemy ? KeyOf(island.Behavior) : "",
                    garrison = island.Garrison.ToList(),
                    structures = island.Structures.Select(structure => new StructureData
                        { kind = KeyOf(structure.Kind), hex = structure.HexId }).ToList(),
                    hexes = island.Hexes.Select(hex => new HexData
                    {
                        q = hex.Q,
                        r = hex.R,
                        biome = Biomes.Get(hex.Biome).Key,
                        toxicity = hex.Toxicity,
                        building = hex.Building.HasValue ? Buildings.Get(hex.Building.Value).Key : ""
                    }).ToList()
                }).ToList()
            };

            return JsonUtility.ToJson(data, true);
        }

        /// <summary>Reads a set. Throws <see cref="InvalidDataException" /> on text that is not one.</summary>
        public static void FromJson(string json, out IslandSetSpec spec, out List<ForgedIsland> islands)
        {
            FileData data;
            try
            {
                data = JsonUtility.FromJson<FileData>(json);
            }
            catch (ArgumentException exception)
            {
                throw new InvalidDataException("Not an island set JSON", exception);
            }

            if (data == null || data.settings == null) throw new InvalidDataException("Not an island set");

            if (data.version > Version) throw new InvalidDataException("The file is newer than the generator: version " + data.version);

            spec = new IslandSetSpec
                { Seed = data.settings.seed, Recipes = data.settings.recipes.Select(ReadRecipe).ToList() };
            islands = (data.islands ?? new List<IslandData>()).Select(ReadIsland).ToList();
        }

        /// <summary>Writes a set into <see cref="Folder" />. Returns the file's path.</summary>
        public static string Save(string name, IslandSetSpec spec, List<ForgedIsland> islands)
        {
            var safe = SafeName(name);
            Directory.CreateDirectory(Folder);
            var path = Path.Combine(Folder, safe + ".json");
            File.WriteAllText(path, ToJson(safe, spec, islands));

            return path;
        }

        /// <summary>Reads a set from <see cref="Folder" /> by its name.</summary>
        public static void Load(string name, out IslandSetSpec spec, out List<ForgedIsland> islands)
        {
            FromJson(File.ReadAllText(Path.Combine(Folder, SafeName(name) + ".json")), out spec, out islands);
        }

        /// <summary>The names of the sets in <see cref="Folder" />, without the extension.</summary>
        public static List<string> List()
        {
            if (!Directory.Exists(Folder)) return new List<string>();

            return Directory.GetFiles(Folder, "*.json").Select(Path.GetFileNameWithoutExtension).OrderBy(name => name)
                .ToList();
        }

        /// <summary>
        ///     The islands of a set the game ships with, from <c>Resources/Islands/&lt;name&gt;</c>,
        ///     or <c>null</c> when there is no such set. This is how the game uses a set.
        /// </summary>
        public static List<ForgedIsland> LoadResource(string name)
        {
            var asset = Resources.Load<TextAsset>(ResourceFolder + "/" + name);
            if (asset == null) return null;

            FromJson(asset.text, out _, out var islands);

            return islands;
        }

        /// <summary>A file name made of the name's letters, digits, dashes and underscores.</summary>
        public static string SafeName(string name)
        {
            var trimmed = (name ?? "").Trim();
            var letters = trimmed
                .Select(letter => char.IsLetterOrDigit(letter) || letter == '-' || letter == '_' ? letter : '_')
                .ToArray();
            var safe = new string(letters).Trim('_');

            return safe.Length > 0 ? safe : "islands";
        }

        private static RecipeData WriteRecipe(IslandRecipe recipe)
        {
            return new RecipeData
            {
                name = recipe.Name,
                count = recipe.Count,
                size = recipe.Size,
                compactness = (float)recipe.Compactness,
                clumping = (float)recipe.Clumping,
                mode = recipe.Mode == BiomeAmountMode.Count ? "count" : "share",
                biomes = Biomes.All.Where(biome => recipe.Biomes[(int)biome.Id] > 0)
                    .Select(biome => new BiomeAmountData { biome = biome.Key, amount = recipe.Biomes[(int)biome.Id] })
                    .ToList(),
                requireBuildable = recipe.RequireBuildable,
                toxicityMin = recipe.ToxicityMin,
                toxicityMax = recipe.ToxicityMax,
                buildingChance = (float)recipe.BuildingChance,
                kind = KeyOf(recipe.Kind),
                shape = KeyOf(recipe.Shape),
                naturalness = (float)recipe.Naturalness,
                fairStart = recipe.FairStart,
                strongholdPicks = recipe.StrongholdPicks
                    .Select(pick => new StrongholdPickData { seed = pick.Key, hex = pick.Value }).ToList(),
                enemy = new EnemyData
                {
                    tier = recipe.Enemy.Tier,
                    sizeByTier = recipe.Enemy.SizeByTier,
                    garrisonByTier = recipe.Enemy.GarrisonByTier,
                    garrison = recipe.Enemy.Garrison.Where(monster => monster.Value > 0)
                        .Select(monster => new MonsterData { unit = monster.Key, count = monster.Value }).ToList(),
                    behavior = KeyOf(recipe.Enemy.Behavior),
                    nests = recipe.Enemy.Nests,
                    towers = recipe.Enemy.Towers
                }
            };
        }

        private static IslandRecipe ReadRecipe(RecipeData data)
        {
            var recipe = new IslandRecipe
            {
                Name = data.name,
                Count = Math.Max(0, data.count),
                Size = data.size,
                Compactness = data.compactness,
                Clumping = data.clumping,
                Mode = data.mode == "count" ? BiomeAmountMode.Count : BiomeAmountMode.Share,
                Biomes = new int[Biomes.All.Count],
                RequireBuildable = data.requireBuildable,
                ToxicityMin = data.toxicityMin,
                ToxicityMax = data.toxicityMax,
                BuildingChance = data.buildingChance,
                Kind = Parse(data.kind, IslandKind.Plain),
                Shape = Parse(data.shape, IslandShape.Blob),
                Naturalness = data.naturalness,
                FairStart = Mathf.Clamp(data.fairStart, 0, FairStart.MaxPerGroup)
            };
            foreach (var pick in data.strongholdPicks ?? new List<StrongholdPickData>())
                recipe.StrongholdPicks[pick.seed] = pick.hex;

            // A version 1 recipe has no enemy part and keeps the defaults.
            if (recipe.Kind == IslandKind.Enemy && data.enemy != null)
            {
                recipe.Enemy = new EnemyRules
                {
                    Tier = EnemyRules.ClampTier(data.enemy.tier),
                    SizeByTier = data.enemy.sizeByTier,
                    GarrisonByTier = data.enemy.garrisonByTier,
                    Behavior = Parse(data.enemy.behavior, EnemyBehaviorMode.ByTier),
                    Nests = Math.Max(0, data.enemy.nests),
                    Towers = Math.Max(0, data.enemy.towers)
                };
                foreach (var monster in data.enemy.garrison ?? new List<MonsterData>())
                    recipe.Enemy.Garrison[Monster(monster.unit)] = Math.Max(0, monster.count);
            }

            foreach (var amount in data.biomes ?? new List<BiomeAmountData>())
                if (TryBiome(amount.biome, out var biome))
                    recipe.Biomes[(int)biome] = Math.Max(0, amount.amount);

            return recipe;
        }

        private static ForgedIsland ReadIsland(IslandData data)
        {
            var island = new ForgedIsland
            {
                Name = data.name,
                Recipe = data.recipe,
                Seed = data.seed,
                Kind = Parse(data.kind, IslandKind.Plain),
                Hexes = (data.hexes ?? new List<HexData>()).Select(ReadHex).ToList()
            };

            if (island.Kind == IslandKind.Player && !string.IsNullOrEmpty(data.stronghold))
                island.StrongholdHexId = OwnHex(island, data.stronghold);

            if (island.Kind == IslandKind.Enemy)
            {
                island.Tier = EnemyRules.ClampTier(data.tier);
                island.Behavior = Parse(data.behavior, IslandBehavior.Drift);
                island.Garrison = (data.garrison ?? new List<string>()).Select(Monster).ToList();
                island.Structures = (data.structures ?? new List<StructureData>()).Select(structure => new EnemyStructure
                {
                    Kind = Parse(structure.kind, EnemyStructureKind.Nest), HexId = OwnHex(island, structure.hex)
                }).ToList();
            }

            return island;
        }

        private static string OwnHex(ForgedIsland island, string hexId)
        {
            if (!island.Hexes.Exists(hex => hex.Id == hexId))
                throw new InvalidDataException("No hex " + hexId + " on the island " + island.Name);

            return hexId;
        }

        private static string Monster(string key)
        {
            if (EnemyRules.Monsters.All(monster => monster.Key != key))
                throw new InvalidDataException("Unknown monster: " + key);

            return key;
        }

        /// <summary>An enum value as the file spells it: "byTier".</summary>
        private static string KeyOf<T>(T value) where T : struct, Enum
        {
            var name = value.ToString();

            return char.ToLowerInvariant(name[0]) + name.Substring(1);
        }

        /// <summary>Reads what <see cref="KeyOf{T}" /> wrote. An older file has no such field and gets the fallback.</summary>
        private static T Parse<T>(string key, T fallback) where T : struct, Enum
        {
            if (string.IsNullOrEmpty(key)) return fallback;

            foreach (T value in Enum.GetValues(typeof(T)))
                if (KeyOf(value) == key)
                    return value;

            throw new InvalidDataException("Unknown " + typeof(T).Name + ": " + key);
        }

        private static HexTile ReadHex(HexData data)
        {
            if (!TryBiome(data.biome, out var biome)) throw new InvalidDataException("Unknown biome: " + data.biome);

            var hex = new HexTile
            {
                Id = HexMath.HexId(data.q, data.r), Q = data.q, R = data.r, Biome = biome,
                Toxicity = Mathf.Clamp(data.toxicity, 0, Tax.DeadToxicityPct)
            };
            if (!string.IsNullOrEmpty(data.building))
            {
                var building = Buildings.All.FirstOrDefault(candidate => candidate.Key == data.building);
                if (building == null) throw new InvalidDataException("Unknown building: " + data.building);

                hex.Building = building.Id;
                hex.Workers = Population.WorkersPerBuilding;
            }

            return hex;
        }

        private static bool TryBiome(string key, out BiomeId biome)
        {
            var found = Biomes.All.FirstOrDefault(candidate => candidate.Key == key);
            biome = found != null ? found.Id : default;

            return found != null;
        }

        [Serializable]
        public sealed class FileData
        {
            public int version = Version;
            public string name;
            public string created;
            public SpecData settings = new();
            public List<IslandData> islands = new();
        }

        [Serializable]
        public sealed class SpecData
        {
            public string seed;
            public List<RecipeData> recipes = new();
        }

        [Serializable]
        public sealed class RecipeData
        {
            public string name;
            public int count;
            public int size;
            public float compactness;
            public float clumping;

            /// <summary>"share" or "count".</summary>
            public string mode;

            public List<BiomeAmountData> biomes = new();
            public bool requireBuildable;
            public int toxicityMin;
            public int toxicityMax;
            public float buildingChance;

            /// <summary>"plain", "player" or "enemy".</summary>
            public string kind;

            /// <summary>"blob", "long", "crescent", "peninsulas" or "twin".</summary>
            public string shape;

            public float naturalness;
            public int fairStart;
            public List<StrongholdPickData> strongholdPicks = new();
            public EnemyData enemy;
        }

        [Serializable]
        public sealed class StrongholdPickData
        {
            /// <summary>The seed of the island the hex was picked on.</summary>
            public string seed;

            public string hex;
        }

        [Serializable]
        public sealed class EnemyData
        {
            public int tier;
            public bool sizeByTier;
            public bool garrisonByTier;
            public List<MonsterData> garrison = new();

            /// <summary>"byTier", "drift" or "approach".</summary>
            public string behavior;

            public int nests;
            public int towers;
        }

        [Serializable]
        public sealed class MonsterData
        {
            public string unit;
            public int count;
        }

        [Serializable]
        public sealed class StructureData
        {
            /// <summary>"nest" or "tower".</summary>
            public string kind;

            public string hex;
        }

        [Serializable]
        public sealed class BiomeAmountData
        {
            public string biome;
            public int amount;
        }

        [Serializable]
        public sealed class IslandData
        {
            public string name;
            public string recipe;
            public string seed;
            public string kind;

            /// <summary>The stronghold's hex, "q,r". Empty on an island that is not a player's.</summary>
            public string stronghold;

            public int tier;

            /// <summary>"drift" or "approach". Empty on an island that is not an enemy's.</summary>
            public string behavior;

            /// <summary>One monster key per monster.</summary>
            public List<string> garrison = new();

            public List<StructureData> structures = new();
            public List<HexData> hexes = new();
        }

        [Serializable]
        public sealed class HexData
        {
            public int q;
            public int r;
            public string biome;
            public int toxicity;

            /// <summary>The building's key, or empty for none.</summary>
            public string building;
        }
    }
}