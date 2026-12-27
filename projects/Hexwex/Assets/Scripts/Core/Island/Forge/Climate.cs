using System;
using System.Collections.Generic;
using System.Linq;
using Hexwex.Core.Common;
using Hexwex.Core.Model;

namespace Hexwex.Core.Island.Forge
{
    /// <summary>
    ///     Which biomes look natural side by side. Every biome has a warmth and a
    ///     moisture; two biomes far apart in them, such as a volcano and a polar
    ///     desert, are in conflict when they touch.
    /// </summary>
    public static class Climate
    {
        /// <summary>Biomes closer than this do not conflict at all.</summary>
        private const double Tolerance = 0.65;

        /// <summary>Swap attempts per hex.</summary>
        private const int SwapsPerHex = 60;

        /// <summary>Warmth -1..1 and moisture 0..1, by <see cref="BiomeId" />.</summary>
        private static readonly (double warmth, double moisture)[] Table =
        {
            (0.1, 0.5), // Grassland
            (0.2, 0.35), // Plains
            (0, 0.6), // Forrest
            (0.7, 0.25), // Savanna
            (0.8, 0.95), // Rainforest
            (-0.6, 0.6), // Taiga
            (-0.8, 0.4), // Tundra
            (0.9, 0), // Desert
            (-1, 0.2), // PolarDesert
            (0.2, 0.95), // Swamp
            (0.7, 0.05), // Badlands
            (0.3, 0.1), // Crater
            (0.9, 0.1), // Volcano
            (0, 0.45), // Hills
            (-0.2, 0.4), // Mountains
            (0, 0.4) // Cliffs
        };

        /// <summary>0 for biomes that fit side by side, and more the worse they fit.</summary>
        public static double Conflict(BiomeId a, BiomeId b)
        {
            var (warmthA, moistureA) = Table[(int)a];
            var (warmthB, moistureB) = Table[(int)b];
            var warmth = warmthA - warmthB;
            var moisture = moistureA - moistureB;

            return Math.Max(0, Math.Sqrt(warmth * warmth + moisture * moisture) - Tolerance);
        }

        /// <summary>The conflict of every touching pair of hexes, summed.</summary>
        public static double Conflict(IReadOnlyList<Axial> cells, IReadOnlyList<BiomeId> biomes)
        {
            var links = Links(cells);
            double sum = 0;
            for (var index = 0; index < cells.Count; index += 1)
                foreach (var other in links[index])
                    if (other > index)
                        sum += Conflict(biomes[index], biomes[other]);

            return sum;
        }

        /// <summary>
        ///     Rearranges the biomes so that fewer conflicting ones touch. It only ever
        ///     swaps two hexes, so the amount of every biome stays exactly the same.
        ///     <paramref name="strength" /> 0 changes nothing. <paramref name="clumping" />
        ///     keeps the swaps from tearing regions apart.
        /// </summary>
        public static void Settle(IReadOnlyList<Axial> cells, BiomeId[] biomes, double strength, double clumping,
            Rng rng)
        {
            if (strength <= 0 || cells.Count < 3) return;

            var links = Links(cells);
            var union = 0.05 + clumping * 0.35;

            double CostAt(int index, BiomeId biome, int except)
            {
                double cost = 0;
                foreach (var other in links[index])
                {
                    if (other == except) continue;

                    cost += strength * Conflict(biome, biomes[other]);
                    if (biome == biomes[other]) cost -= union;
                }

                return cost;
            }

            for (var attempt = 0; attempt < cells.Count * SwapsPerHex; attempt += 1)
            {
                var a = rng.NextIndex(cells.Count);
                var b = rng.NextIndex(cells.Count);
                if (biomes[a] == biomes[b]) continue;

                // The pair's own link costs the same either way round, so it is left out.
                var before = CostAt(a, biomes[a], b) + CostAt(b, biomes[b], a);
                var after = CostAt(a, biomes[b], b) + CostAt(b, biomes[a], a);
                if (after < before - 1e-9) (biomes[a], biomes[b]) = (biomes[b], biomes[a]);
            }
        }

        private static int[][] Links(IReadOnlyList<Axial> cells)
        {
            var indexOf = new Dictionary<Axial, int>();
            for (var index = 0; index < cells.Count; index += 1) indexOf[cells[index]] = index;

            return cells.Select(cell => HexMath.Neighbors(cell.Q, cell.R).Where(indexOf.ContainsKey)
                .Select(neighbor => indexOf[neighbor]).ToArray()).ToArray();
        }
    }
}
