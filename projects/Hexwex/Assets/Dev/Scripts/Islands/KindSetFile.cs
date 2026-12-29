using System;
using System.Collections.Generic;
using System.IO;
using System.Linq;
using Hexwex.Core.Battle.Level;
using Hexwex.Core.Island.Forge;
using Hexwex.View.Island;
using UnityEngine;

namespace Hexwex.Dev.Islands
{
    /// <summary>
    ///     The generator's sets on disk. The file is the game's own
    ///     <see cref="IslandSetFile" /> with one more section, <c>dev</c>, that holds
    ///     the kinds, strongholds, garrisons and structures. The game's reader skips
    ///     the section, so it can load the land of the very same file. A file without
    ///     the section opens as plain islands.
    /// </summary>
    public static class KindSetFile
    {
        public static string ToJson(string name, IslandTypeSet set, List<KindIsland> islands)
        {
            var json = IslandSetFile.ToJson(name, set.ToSpec(), islands.Select(island => island.Land).ToList());
            var section = new SectionData
            {
                types = set.Types.Select(WriteType).ToList(), islands = islands.Select(WriteIsland).ToList()
            };

            // The section goes in front of the brace that closes the file.
            return json.Substring(0, json.LastIndexOf('}')).TrimEnd() + ",\n    \"dev\": " +
                   JsonUtility.ToJson(section, true) + "\n}";
        }

        /// <summary>Reads a set. Throws <see cref="InvalidDataException" /> on text that is not one.</summary>
        public static void FromJson(string json, out IslandTypeSet set, out List<KindIsland> islands)
        {
            IslandSetFile.FromJson(json, out var spec, out var lands);
            var section = JsonUtility.FromJson<FileData>(json).dev ?? new SectionData();
            var types = section.types ?? new List<TypeData>();
            var kinds = section.islands ?? new List<IslandData>();
            var isPlain = types.Count == 0 && kinds.Count == 0;
            if (!isPlain && (types.Count != spec.Recipes.Count || kinds.Count != lands.Count))
                throw new InvalidDataException("The dev section does not match the islands of the file");

            set = new IslandTypeSet
            {
                Seed = spec.Seed,
                Types = spec.Recipes.Select((recipe, index) =>
                    isPlain ? new IslandType { Land = recipe } : ReadType(types[index], recipe)).ToList()
            };
            islands = lands.Select((land, index) =>
                isPlain ? new KindIsland { Land = land } : ReadIsland(kinds[index], land)).ToList();
        }

        /// <summary>Writes a set next to the game's sets. Returns the file's path.</summary>
        public static string Save(string name, IslandTypeSet set, List<KindIsland> islands)
        {
            Directory.CreateDirectory(IslandSetFile.Folder);
            var path = PathOf(name);
            File.WriteAllText(path, ToJson(IslandSetFile.SafeName(name), set, islands));

            return path;
        }

        public static void Load(string name, out IslandTypeSet set, out List<KindIsland> islands)
        {
            FromJson(File.ReadAllText(PathOf(name)), out set, out islands);
        }

        private static string PathOf(string name)
        {
            return Path.Combine(IslandSetFile.Folder, IslandSetFile.SafeName(name) + ".json");
        }

        private static TypeData WriteType(IslandType type)
        {
            return new TypeData
            {
                kind = KeyOf(type.Kind),
                shape = KeyOf(type.Shape),
                naturalness = (float)type.Naturalness,
                fairStart = type.FairStart,
                strongholdPicks = type.StrongholdPicks
                    .Select(pick => new StrongholdPickData { seed = pick.Key, hex = pick.Value }).ToList(),
                enemy = new EnemyData
                {
                    tier = type.Enemy.Tier,
                    sizeByTier = type.Enemy.SizeByTier,
                    garrisonByTier = type.Enemy.GarrisonByTier,
                    garrison = type.Enemy.Garrison.Where(monster => monster.Value > 0)
                        .Select(monster => new MonsterData { unit = monster.Key, count = monster.Value }).ToList(),
                    behavior = KeyOf(type.Enemy.Behavior),
                    nests = type.Enemy.Nests,
                    towers = type.Enemy.Towers
                }
            };
        }

        private static IslandType ReadType(TypeData data, IslandRecipe land)
        {
            var type = new IslandType
            {
                Land = land,
                Kind = Parse(data.kind, IslandKind.Plain),
                Shape = Parse(data.shape, IslandShape.Blob),
                Naturalness = data.naturalness,
                FairStart = Mathf.Clamp(data.fairStart, 0, FairStart.MaxPerGroup),
                Enemy = new EnemyRules
                {
                    Tier = RaidRules.ClampTier(data.enemy.tier),
                    SizeByTier = data.enemy.sizeByTier,
                    GarrisonByTier = data.enemy.garrisonByTier,
                    Behavior = Parse(data.enemy.behavior, EnemyBehaviorMode.ByTier),
                    Nests = Math.Max(0, data.enemy.nests),
                    Towers = Math.Max(0, data.enemy.towers)
                }
            };
            foreach (var pick in data.strongholdPicks) type.StrongholdPicks[pick.seed] = pick.hex;

            foreach (var monster in data.enemy.garrison)
                type.Enemy.Garrison[Monster(monster.unit)] = Math.Max(0, monster.count);

            return type;
        }

        private static IslandData WriteIsland(KindIsland island)
        {
            return new IslandData
            {
                kind = KeyOf(island.Kind),
                stronghold = island.StrongholdHexId ?? "",
                tier = island.Tier,
                behavior = island.Kind == IslandKind.Enemy ? KeyOf(island.Behavior) : "",
                garrison = island.Garrison.ToList(),
                structures = island.Structures.Select(structure => new StructureData
                    { kind = KeyOf(structure.Kind), hex = structure.HexId }).ToList()
            };
        }

        private static KindIsland ReadIsland(IslandData data, ForgedIsland land)
        {
            var island = new KindIsland { Land = land, Kind = Parse(data.kind, IslandKind.Plain) };
            if (island.Kind == IslandKind.Player && !string.IsNullOrEmpty(data.stronghold))
                island.StrongholdHexId = OwnHex(land, data.stronghold);

            if (island.Kind == IslandKind.Enemy)
            {
                island.Tier = RaidRules.ClampTier(data.tier);
                island.Behavior = Parse(data.behavior, IslandBehavior.Drift);
                island.Garrison = data.garrison.Select(Monster).ToList();
                island.Structures = data.structures.Select(structure => new EnemyStructure
                {
                    Kind = Parse(structure.kind, EnemyStructureKind.Nest), HexId = OwnHex(land, structure.hex)
                }).ToList();
            }

            return island;
        }

        private static string OwnHex(ForgedIsland land, string hexId)
        {
            if (!land.Hexes.Exists(hex => hex.Id == hexId))
                throw new InvalidDataException("No hex " + hexId + " on the island " + land.Name);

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

        /// <summary>Reads what <see cref="KeyOf{T}" /> wrote. An empty field gets the fallback.</summary>
        private static T Parse<T>(string key, T fallback) where T : struct, Enum
        {
            if (string.IsNullOrEmpty(key)) return fallback;

            foreach (T value in Enum.GetValues(typeof(T)))
                if (KeyOf(value) == key)
                    return value;

            throw new InvalidDataException("Unknown " + typeof(T).Name + ": " + key);
        }

        [Serializable]
        private sealed class FileData
        {
            public SectionData dev = new();
        }

        /// <summary>One entry per recipe and per island of the file, in their order.</summary>
        [Serializable]
        private sealed class SectionData
        {
            public List<TypeData> types = new();
            public List<IslandData> islands = new();
        }

        [Serializable]
        private sealed class TypeData
        {
            /// <summary>"plain", "player" or "enemy".</summary>
            public string kind;

            /// <summary>"blob", "long", "crescent", "peninsulas" or "twin".</summary>
            public string shape;

            public float naturalness;
            public int fairStart;
            public List<StrongholdPickData> strongholdPicks = new();
            public EnemyData enemy = new();
        }

        [Serializable]
        private sealed class StrongholdPickData
        {
            /// <summary>The seed of the island the hex was picked on.</summary>
            public string seed;

            public string hex;
        }

        [Serializable]
        private sealed class EnemyData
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
        private sealed class MonsterData
        {
            public string unit;
            public int count;
        }

        [Serializable]
        private sealed class IslandData
        {
            public string kind;

            /// <summary>The stronghold's hex, "q,r". Empty on an island that is not a player's.</summary>
            public string stronghold;

            public int tier;

            /// <summary>"drift" or "approach". Empty on an island that is not an enemy's.</summary>
            public string behavior;

            /// <summary>One monster key per monster.</summary>
            public List<string> garrison = new();

            public List<StructureData> structures = new();
        }

        [Serializable]
        private sealed class StructureData
        {
            /// <summary>"nest" or "tower".</summary>
            public string kind;

            public string hex;
        }
    }
}
