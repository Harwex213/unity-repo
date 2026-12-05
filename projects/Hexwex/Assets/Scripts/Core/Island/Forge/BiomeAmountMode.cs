namespace Hexwex.Core.Island.Forge
{
    /// <summary>How a recipe's biome numbers are read.</summary>
    public enum BiomeAmountMode
    {
        /// <summary>Relative weights: the island's size is shared out among the biomes in proportion.</summary>
        Share,

        /// <summary>Exact hex counts: the island has that many hexes of each biome, and its size is their sum.</summary>
        Count
    }
}