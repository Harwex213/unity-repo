using System;
using System.Collections.Generic;
using Hexwex.Core.Model;

namespace Hexwex.Core.Catalog
{
    /// <summary>
    ///     Every building of the game. A building is a die per biome: the work shift of the
    ///     Ostrov config has five equally likely outcomes, and each outcome is a face.
    ///
    ///     The code holds the ids, the prices and the dice of the prototype
    ///     (<c>core/buildings.ts</c>). <see cref="Install" /> lays the Ostrov config over
    ///     them: its biomes, its shifts and its groups win. Until a config is installed the
    ///     prototype's dice stand.
    /// </summary>
    public static class Buildings
    {
        private static IReadOnlyList<Building> _all = CreateDefaults();
        private static Dictionary<BuildingId, Building> _byId = Index(_all);
        private static IReadOnlyList<BuildingGroup> _groups = BuildingGroups.Place(BuildingGroups.Default, _all);

        /// <summary>The prototype's order, then the buildings the config added. The rivals' starting islands pick from it by index.</summary>
        public static IReadOnlyList<Building> All => _all;

        /// <summary>The groups of the building bar, parents before their children.</summary>
        public static IReadOnlyList<BuildingGroup> Groups => _groups;

        /// <summary>What the installed config could not use. Empty for the defaults.</summary>
        public static IReadOnlyList<string> Warnings { get; private set; } = Array.Empty<string>();

        /// <summary>Lays a config over the prototype's buildings. A <c>null</c> config brings the defaults back.</summary>
        public static void Install(BuildingConfig config)
        {
            var buildings = CreateDefaults();
            var warnings = new List<string>();
            config?.ApplyTo(buildings, warnings);

            _all = buildings;
            _byId = Index(buildings);
            _groups = BuildingGroups.Place(config?.Groups ?? BuildingGroups.Default, buildings);
            Warnings = warnings;
        }

        public static Building Get(BuildingId id)
        {
            return _byId[id];
        }

        public static bool CanBuildOn(Building building, BiomeId biomeId)
        {
            return building.Biomes.Contains(biomeId);
        }

        /// <summary>The regular buildings a biome can host. Trophy buildings are left out.</summary>
        public static List<Building> ForBiome(BiomeId biomeId)
        {
            var allowed = new List<Building>();
            for (var index = 0; index < All.Count; index += 1)
                if (!All[index].Trophy && CanBuildOn(All[index], biomeId))
                    allowed.Add(All[index]);

            return allowed;
        }

        /// <summary>What a generated island may stand on a biome: no trophy and no mock.</summary>
        public static List<Building> ForGeneratedIsland(BiomeId biomeId)
        {
            return ForBiome(biomeId).FindAll(building => !building.Mock);
        }

        /// <summary>The player owns a central converter: their buildings leave no toxicity.</summary>
        public static bool HasConverter(Player player)
        {
            for (var index = 0; index < player.Hexes.Count; index += 1)
                if (player.Hexes[index].Building == BuildingId.Converter)
                    return true;

            return false;
        }

        /// <summary>A trophy building is locked until its owner has defeated the boss.</summary>
        public static bool IsUnlocked(Player player, Building building)
        {
            return !building.Trophy || player.BossSlain;
        }

        /// <summary>The die a building rolls on a biome. Empty where it rolls nothing.</summary>
        public static Face[] FacesOn(Building building, BiomeId biomeId)
        {
            return building.Dice.TryGetValue(biomeId, out var faces) ? faces : Array.Empty<Face>();
        }

        /// <summary>Index of the face the biome adds to the die, or -1.</summary>
        public static int BiomeFaceIndexOn(Building building, BiomeId biomeId)
        {
            return building.BiomeFaceIndex.TryGetValue(biomeId, out var index) ? index : -1;
        }

        /// <summary>
        ///     The die the building card shows: the one on the first biome that has one,
        ///     in the order of <see cref="BiomeId" />. Empty for a building without a die.
        /// </summary>
        public static Face[] PreviewFaces(Building building)
        {
            foreach (BiomeId biomeId in Enum.GetValues(typeof(BiomeId)))
                if (building.Dice.TryGetValue(biomeId, out var faces) && faces.Length > 0)
                    return faces;

            return Array.Empty<Face>();
        }

        /// <summary>The mean amount a die pays per roll, before the hex's toxicity.</summary>
        public static double AverageAmount(IReadOnlyList<Face> faces)
        {
            if (faces.Count == 0) return 0;

            double sum = 0;
            for (var index = 0; index < faces.Count; index += 1) sum += faces[index].Amount;

            return sum / faces.Count;
        }

        /// <summary>The mean toxicity a die leaves per roll, in face points.</summary>
        public static double AverageToxicity(IReadOnlyList<Face> faces)
        {
            if (faces.Count == 0) return 0;

            double sum = 0;
            for (var index = 0; index < faces.Count; index += 1) sum += faces[index].Toxicity;

            return sum / faces.Count;
        }

        public static double AverageYieldOn(Building building, BiomeId biomeId)
        {
            return AverageAmount(FacesOn(building, biomeId));
        }

        /// <summary>What the hex panel suggests: the allowed building with the richest die.</summary>
        public static Building BestForBiome(BiomeId biomeId)
        {
            var allowed = ForBiome(biomeId);
            Building best = null;

            for (var index = 0; index < allowed.Count; index += 1)
                if (best == null || AverageYieldOn(allowed[index], biomeId) > AverageYieldOn(best, biomeId))
                    best = allowed[index];

            return best;
        }

        /// <summary>The price after technologies. Masonry takes a stone off every building.</summary>
        public static BuildCost EffectiveCost(Building building, int stoneDiscount)
        {
            return new BuildCost(Math.Max(0, building.Cost.Stone - stoneDiscount), building.Cost.Wood,
                building.Cost.Hammers);
        }

        public static bool CanAfford(ResourcePool pool, Building building, int stoneDiscount)
        {
            var cost = EffectiveCost(building, stoneDiscount);

            return pool[ResourceId.Stone] >= cost.Stone && pool[ResourceId.Wood] >= cost.Wood &&
                   pool[ResourceId.Hammers] >= cost.Hammers;
        }

        private static Dictionary<BuildingId, Building> Index(IReadOnlyList<Building> buildings)
        {
            var byId = new Dictionary<BuildingId, Building>();
            for (var index = 0; index < buildings.Count; index += 1) byId[buildings[index].Id] = buildings[index];

            return byId;
        }

        /* ---------- the prototype's dice ---------- */

        /// <summary>
        ///     A die of the prototype: the base faces on every biome it lists, plus the face
        ///     that biome adds.
        /// </summary>
        private static Building Legacy(Building building, Face[] baseFaces, Dictionary<BiomeId, Face> biomeFaces)
        {
            foreach (var pair in biomeFaces)
            {
                var faces = new Face[baseFaces.Length + 1];
                Array.Copy(baseFaces, faces, baseFaces.Length);
                faces[faces.Length - 1] = pair.Value;

                building.Biomes.Add(pair.Key);
                building.Dice[pair.Key] = faces;
                building.BiomeFaceIndex[pair.Key] = faces.Length - 1;
            }

            return building;
        }

        /// <summary>A building the config added: no die and every biome until the config says more.</summary>
        private static Building Mock(BuildingId id, string key, BuildCost cost)
        {
            var building = new Building { Id = id, Key = key, Cost = cost, Mock = true };
            foreach (BiomeId biomeId in Enum.GetValues(typeof(BiomeId))) building.Biomes.Add(biomeId);

            return building;
        }

        /// <summary>
        ///     Village, masons guild, observatory and university are written in the spec
        ///     with the same numbers on the same eight biomes; only the resource differs.
        /// </summary>
        private static Face[] SettlementBaseFaces(ResourceId resource)
        {
            return new[]
            {
                new Face(resource, 1, 0),
                new Face(resource, 2, 2),
                new Face(resource, 3, 3),
                new Face(resource, 1, 1)
            };
        }

        private static Dictionary<BiomeId, Face> SettlementBiomeFaces(ResourceId resource)
        {
            return new Dictionary<BiomeId, Face>
            {
                { BiomeId.Grassland, new Face(resource, 3, 1) },
                { BiomeId.Plains, new Face(resource, 2, 1) },
                { BiomeId.Desert, new Face(resource, 1, 2) },
                { BiomeId.Tundra, new Face(resource, 2, 2) },
                { BiomeId.PolarDesert, new Face(resource, 1, 3) },
                { BiomeId.Swamp, new Face(resource, 2, 3) },
                { BiomeId.Badlands, new Face(resource, 1, 4) },
                { BiomeId.Cliffs, new Face(resource, 1, 0) }
            };
        }

        private static Building Settlement(BuildingId id, string key, ResourceId resource, BuildCost cost)
        {
            return Legacy(new Building { Id = id, Key = key, Yields = resource, Cost = cost },
                SettlementBaseFaces(resource), SettlementBiomeFaces(resource));
        }

        private static IReadOnlyList<Building> CreateDefaults()
        {
            // The converter stands on any biome, and no face leaves toxicity.
            var converterFaces = new Dictionary<BiomeId, Face>();
            foreach (BiomeId biomeId in Enum.GetValues(typeof(BiomeId)))
                converterFaces[biomeId] = new Face(ResourceId.Mana, 2, 0);

            return new[]
            {
                Legacy(new Building { Id = BuildingId.Farm, Key = "farm", Yields = ResourceId.Food, Cost = new BuildCost(1, 3, 1) },
                    new[]
                    {
                        new Face(ResourceId.Food, 1, 5), new Face(ResourceId.Food, 5, 3),
                        new Face(ResourceId.Food, 3, 0), new Face(ResourceId.Food, 3, 3)
                    },
                    new Dictionary<BiomeId, Face>
                    {
                        { BiomeId.Grassland, new Face(ResourceId.Food, 4, 1) },
                        { BiomeId.Plains, new Face(ResourceId.Food, 2, 0) },
                        { BiomeId.Tundra, new Face(ResourceId.Food, 2, 0) },
                        { BiomeId.Swamp, new Face(ResourceId.Food, 5, 3) },
                        { BiomeId.Hills, new Face(ResourceId.Food, 3, 1) }
                    }),
                Legacy(new Building { Id = BuildingId.Mine, Key = "mine", Yields = ResourceId.Stone, Cost = new BuildCost(3, 2, 2) },
                    new[]
                    {
                        new Face(ResourceId.Stone, 1, 0), new Face(ResourceId.Stone, 5, 3),
                        new Face(ResourceId.Stone, 3, 2), new Face(ResourceId.Stone, 3, 1)
                    },
                    new Dictionary<BiomeId, Face>
                    {
                        { BiomeId.Mountains, new Face(ResourceId.Stone, 7, 3) },
                        { BiomeId.Volcano, new Face(ResourceId.Stone, 10, 5) },
                        { BiomeId.Crater, new Face(ResourceId.Stone, 3, 1) },
                        { BiomeId.Cliffs, new Face(ResourceId.Stone, 4, 1) },
                        { BiomeId.Swamp, new Face(ResourceId.Stone, 2, 1) }
                    }),
                Legacy(new Building { Id = BuildingId.Sawmill, Key = "sawmill", Yields = ResourceId.Wood, Cost = new BuildCost(2, 3, 1) },
                    new[]
                    {
                        new Face(ResourceId.Wood, 1, 0), new Face(ResourceId.Wood, 5, 3),
                        new Face(ResourceId.Wood, 3, 2), new Face(ResourceId.Wood, 3, 1)
                    },
                    new Dictionary<BiomeId, Face>
                    {
                        { BiomeId.Forrest, new Face(ResourceId.Wood, 5, 1) },
                        { BiomeId.Savanna, new Face(ResourceId.Wood, 2, 0) },
                        { BiomeId.Rainforest, new Face(ResourceId.Wood, 8, 4) },
                        { BiomeId.Taiga, new Face(ResourceId.Wood, 5, 2) }
                    }),
                Settlement(BuildingId.Village, "village", ResourceId.Population, new BuildCost(3, 3, 1)),
                Settlement(BuildingId.MasonsGuild, "masons_guild", ResourceId.Hammers, new BuildCost(4, 2, 2)),
                Settlement(BuildingId.Observatory, "observatory", ResourceId.Scouting, new BuildCost(3, 3, 3)),
                Settlement(BuildingId.University, "university", ResourceId.Science, new BuildCost(4, 4, 3)),
                // The win condition. It turns the toxicity of every building of its
                // owner off, and building it is the victory over the poison.
                Legacy(new Building
                    {
                        Id = BuildingId.Converter, Key = "converter", Yields = ResourceId.Mana,
                        Cost = new BuildCost(10, 10, 6), Trophy = true
                    },
                    new[]
                    {
                        new Face(ResourceId.Mana, 1, 0), new Face(ResourceId.Mana, 2, 0),
                        new Face(ResourceId.Mana, 3, 0), new Face(ResourceId.Mana, 2, 0)
                    },
                    converterFaces),
                // The buildings the Ostrov config added. The prices are drafts.
                Mock(BuildingId.SurvivorsOutpost, "survivors_outpost", new BuildCost(1, 1, 0)),
                Mock(BuildingId.WaterTower, "water_tower", new BuildCost(2, 2, 1)),
                Mock(BuildingId.Forge, "forge", new BuildCost(3, 1, 2)),
                Mock(BuildingId.ElectricStation, "electric_station", new BuildCost(4, 2, 3)),
                Mock(BuildingId.ArtilleryTower, "artillery_tower", new BuildCost(4, 2, 2)),
                Mock(BuildingId.Barricades, "barricades", new BuildCost(1, 2, 0)),
                Mock(BuildingId.CyberpsychoGhetto, "cyberpsycho_ghetto", new BuildCost(3, 3, 1))
            };
        }
    }
}
