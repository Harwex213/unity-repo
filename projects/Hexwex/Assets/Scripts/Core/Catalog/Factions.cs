using System;
using System.Collections.Generic;
using Hexwex.Core.Localization;
using Hexwex.Core.Model;

namespace Hexwex.Core.Catalog
{
    /// <summary>
    ///     The six factions of the island world (<c>core/factions.ts</c>). Their mobs
    ///     hold the wild islands of the globe. World generation gives every held
    ///     island one owning faction, guided by the biomes each faction prefers.
    ///     Helios holds exactly one island: the boss's lair, its city Nexus Arcology.
    /// </summary>
    public static class Factions
    {
        /// <summary>The one city of Helios. It stands in the boss's lair.</summary>
        public static string NexusArcologyName => Loc.T("faction.helios.city");

        /// <summary>A faction from the biome list weighs this much in the roll.</summary>
        private const int BiomeWeight = 2;

        /// <summary>A faction from the island-size rules weighs this much in the roll.</summary>
        private const int SizeWeight = 1;

        /// <summary>A cell with this many wild islands or more counts as large land.</summary>
        private const int LargeIslandCount = 3;

        /// <summary>The order is the order of <see cref="FactionId" />, and <see cref="Pick" /> rolls by it.</summary>
        public static readonly IReadOnlyList<Faction> All = new[]
        {
            new Faction
            {
                Id = FactionId.ChildrenOfRoots,
                Key = "children_of_roots",
                Biomes = new[] { BiomeId.Grassland, BiomeId.Forrest, BiomeId.Rainforest, BiomeId.Swamp }
            },
            new Faction
            {
                Id = FactionId.AzureConcordat,
                Key = "azure_concordat",
                Biomes = new[] { BiomeId.Plains, BiomeId.Cliffs }
            },
            new Faction
            {
                Id = FactionId.IronFrontier,
                Key = "iron_frontier",
                Biomes = new[] { BiomeId.Hills, BiomeId.Mountains, BiomeId.Badlands, BiomeId.Volcano }
            },
            new Faction
            {
                Id = FactionId.WhiteSpark,
                Key = "white_spark",
                Biomes = new[] { BiomeId.Crater, BiomeId.PolarDesert }
            },
            new Faction
            {
                Id = FactionId.CrimsonTide,
                Key = "crimson_tide",
                Biomes = new[] { BiomeId.Cliffs }
            },
            new Faction
            {
                Id = FactionId.Helios,
                Key = "helios",
                Biomes = new BiomeId[0]
            }
        };

        public static Faction Get(FactionId id)
        {
            return All[(int)id];
        }

        /// <summary>
        ///     The owner of a held island, rolled with <paramref name="roll" /> in [0, 1).
        ///     - A faction whose biome list holds the biome gets weight 2.
        ///     - Large land (3 wild islands) adds the Azure Concordat with weight 1.
        ///     - A lone small island adds the Crimson Tide with weight 1.
        ///     - A biome no faction names falls back to the closest faction.
        ///     Helios never takes part: it holds only the boss's lair.
        /// </summary>
        public static FactionId Pick(BiomeId biome, int islandCount, double roll)
        {
            // The prototype rolls over a Map, which keeps the order of first insertion.
            var order = new List<FactionId>();
            var weights = new Dictionary<FactionId, int>();

            void Add(FactionId id, int weight)
            {
                if (!weights.ContainsKey(id))
                {
                    order.Add(id);
                    weights[id] = 0;
                }

                weights[id] += weight;
            }

            foreach (var faction in All)
                if (Array.IndexOf(faction.Biomes, biome) >= 0)
                    Add(faction.Id, BiomeWeight);

            if (order.Count == 0) Add(Fallback(biome), BiomeWeight);

            if (islandCount >= LargeIslandCount) Add(FactionId.AzureConcordat, SizeWeight);

            if (islandCount == 1) Add(FactionId.CrimsonTide, SizeWeight);

            var total = 0;
            foreach (var id in order) total += weights[id];

            var left = roll * total;
            foreach (var id in order)
            {
                left -= weights[id];
                if (left < 0) return id;
            }

            return order[order.Count - 1];
        }

        /// <summary>
        ///     Biomes no faction names in its lore. Each one goes to the faction whose
        ///     land it is closest to, so every held island gets an owner.
        /// </summary>
        private static FactionId Fallback(BiomeId biome)
        {
            switch (biome)
            {
                case BiomeId.Tundra:
                // The game has no ruins biome. The desert stands in for "руины".
                case BiomeId.Desert:
                    return FactionId.WhiteSpark;
                default:
                    return FactionId.ChildrenOfRoots;
            }
        }
    }
}