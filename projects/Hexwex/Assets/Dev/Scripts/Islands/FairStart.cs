using System;
using System.Collections.Generic;
using System.Linq;
using Hexwex.Core.Common;
using Hexwex.Core.Island;
using Hexwex.Core.Model;

namespace Hexwex.Dev.Islands
{
    /// <summary>
    ///     The land around a home island's stronghold: where the stronghold goes, and
    ///     enough hexes to mine, to log and to farm close to it.
    /// </summary>
    public static class FairStart
    {
        /// <summary>"Close" is within this many steps of the stronghold.</summary>
        public const int Radius = 2;

        /// <summary>Three kinds of hexes have to fit into the 18 around the stronghold.</summary>
        public const int MaxPerGroup = 5;

        /// <summary>
        ///     The biomes of a mine, of a lumber camp and of a farm. The game keeps its own
        ///     list private in <see cref="IslandGen" />; a test checks that the two agree.
        /// </summary>
        public static readonly IReadOnlyList<BiomeId[]> StartGroups = new[]
        {
            new[] { BiomeId.Mountains, BiomeId.Volcano, BiomeId.Crater, BiomeId.Cliffs },
            new[] { BiomeId.Forrest, BiomeId.Taiga, BiomeId.Rainforest, BiomeId.Savanna },
            new[] { BiomeId.Grassland, BiomeId.Plains, BiomeId.Hills }
        };

        /// <summary>The hex with the most land close to it; the nearest to the origin among equals.</summary>
        public static int StrongholdIndex(IReadOnlyList<Axial> cells)
        {
            var best = 0;
            var bestLand = -1;
            for (var index = 0; index < cells.Count; index += 1)
            {
                var land = cells.Count(cell => IsClose(cell, cells[index]));
                var isNearer = land == bestLand && FromOrigin(cells[index]) < FromOrigin(cells[best]);
                if (land <= bestLand && !isNearer) continue;

                best = index;
                bestLand = land;
            }

            return best;
        }

        /// <summary>
        ///     Brings at least <paramref name="perGroup" /> hexes of each of
        ///     <see cref="StartGroups" /> close to the stronghold. A missing
        ///     hex is swapped in from farther away, which keeps the biome amounts. Only
        ///     when the island has none to spare is a hex rewritten. A scrap of land too
        ///     small for all of them gets as many of each as fit.
        /// </summary>
        public static void Ensure(IReadOnlyList<Axial> cells, BiomeId[] biomes, int stronghold, int perGroup,
            IReadOnlyList<int> amounts, Rng rng)
        {
            perGroup = Math.Min(MaxPerGroup, perGroup);
            var close = Enumerable.Range(0, cells.Count)
                .Where(index => index != stronghold && IsClose(cells[index], cells[stronghold])).ToList();
            var far = Enumerable.Range(0, cells.Count).Except(close).ToList();
            var groups = StartGroups;

            // One of each first, then two of each: a small island is short of all three alike.
            for (var wanted = 1; wanted <= perGroup; wanted += 1)
                foreach (var group in groups)
                {
                    if (close.Count(index => Has(group, biomes[index])) >= wanted) continue;

                    var spare = close.Where(index =>
                    {
                        var own = groups.FirstOrDefault(other => Has(other, biomes[index]));

                        return own == null || close.Count(other => Has(own, biomes[other])) > wanted;
                    }).ToList();
                    if (spare.Count == 0) continue;

                    var donors = far.Where(index => Has(group, biomes[index])).ToList();
                    if (donors.Count > 0)
                    {
                        var donor = rng.Pick(donors);
                        var place = BestPlace(cells, biomes, spare, biomes[donor], rng);
                        (biomes[place], biomes[donor]) = (biomes[donor], biomes[place]);
                    }
                    else
                    {
                        // A biome the recipe asks for, when the group has one.
                        var asked = group.Where(candidate => amounts[(int)candidate] > 0).ToList();
                        var biome = rng.Pick(asked.Count > 0 ? asked : group.ToList());
                        biomes[BestPlace(cells, biomes, spare, biome, rng)] = biome;
                    }
                }
        }

        /// <summary>How many hexes to mine, to log and to farm are close to the stronghold.</summary>
        public static int[] Count(IReadOnlyList<HexTile> hexes, string strongholdHexId)
        {
            var stronghold = hexes.FirstOrDefault(hex => hex.Id == strongholdHexId);
            if (stronghold == null) return new int[StartGroups.Count];

            return StartGroups.Select(group => hexes.Count(hex =>
                hex != stronghold && IsClose(hex.Axial, stronghold.Axial) && Has(group, hex.Biome))).ToArray();
        }

        /// <summary>The candidate where the biome clashes least with its neighbours; a random one among equals.</summary>
        private static int BestPlace(IReadOnlyList<Axial> cells, BiomeId[] biomes, List<int> candidates, BiomeId biome,
            Rng rng)
        {
            var costs = candidates.Select(candidate => Enumerable.Range(0, cells.Count)
                .Where(index => HexMath.Distance(cells[index].Q, cells[index].R, cells[candidate].Q,
                    cells[candidate].R) == 1)
                .Sum(index => Climate.Conflict(biome, biomes[index]))).ToList();
            var least = costs.Min();

            return rng.Pick(candidates.Where((_, index) => costs[index] <= least + 1e-9).ToList());
        }

        private static bool Has(BiomeId[] group, BiomeId biome)
        {
            return Array.IndexOf(group, biome) >= 0;
        }

        private static bool IsClose(Axial a, Axial b)
        {
            return HexMath.Distance(a.Q, a.R, b.Q, b.R) <= Radius;
        }

        private static int FromOrigin(Axial cell)
        {
            return HexMath.Distance(cell.Q, cell.R, 0, 0);
        }
    }
}
