using System.Collections.Generic;
using Hexwex.Core.Model;

namespace Hexwex.Core.Catalog
{
    /// <summary>The 16 biomes of the spec (<c>core/biomes.ts</c>), in the spec's order.</summary>
    public static class Biomes
    {
        /// <summary>The order is the order of <see cref="BiomeId" />, and island generation picks by it.</summary>
        public static readonly IReadOnlyList<Biome> All = new[]
        {
            new Biome(BiomeId.Grassland, "grassland", "#6fae4f",
                "#3f6b2c"),
            new Biome(BiomeId.Plains, "plains", "#a8bd5e", "#6d7a35"),
            new Biome(BiomeId.Forrest, "forrest", "#3f7d43", "#24512a"),
            new Biome(BiomeId.Savanna, "savanna", "#c2a24c", "#83682a"),
            new Biome(BiomeId.Rainforest, "rainforest", "#2f7d5c",
                "#18503a"),
            new Biome(BiomeId.Taiga, "taiga", "#356b55", "#1d4436"),
            new Biome(BiomeId.Tundra, "tundra",
                "#8fa79b", "#5c6f66"),
            new Biome(BiomeId.Desert, "desert", "#dcc179", "#a08a4a"),
            new Biome(BiomeId.PolarDesert, "polar_desert",
                "#c9dbe4", "#8ea6b2"),
            new Biome(BiomeId.Swamp, "swamp", "#5c6b3a", "#38421f"),
            new Biome(BiomeId.Badlands, "badlands", "#a2603f", "#6b3a23"),
            new Biome(BiomeId.Crater, "crater", "#7a6f66", "#4b433d"),
            new Biome(BiomeId.Volcano, "volcano", "#6b3733", "#41201d"),
            new Biome(BiomeId.Hills, "hills", "#8a9a4e",
                "#5a672f"),
            new Biome(BiomeId.Mountains, "mountains", "#8d8f96", "#585b62"),
            new Biome(BiomeId.Cliffs, "cliffs", "#7e8894",
                "#4e565f")
        };

        public static Biome Get(BiomeId id)
        {
            return All[(int)id];
        }
    }
}