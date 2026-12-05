using System.Collections.Generic;
using Hexwex.Core.Catalog;
using Hexwex.Core.Model;

namespace Hexwex.Core.Island.Forge
{
    /// <summary>One generated island.</summary>
    public sealed class ForgedIsland
    {
        public List<HexTile> Hexes = new();

        /// <summary>The recipe's name and the island's number in it: "Лесной 2".</summary>
        public string Name;

        public string Recipe;

        /// <summary>The seed text the island grew from. The same spec always grows the same island.</summary>
        public string Seed;

        /// <summary>How many hexes of each biome, by <see cref="BiomeId" />.</summary>
        public int[] BiomeCounts()
        {
            var counts = new int[Biomes.All.Count];
            foreach (var hex in Hexes) counts[(int)hex.Biome] += 1;

            return counts;
        }
    }
}