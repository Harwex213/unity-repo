namespace Hexwex.Dev.Islands
{
    /// <summary>The figure an island's outline grows into. Small islands, under a dozen hexes, barely show it.</summary>
    public enum IslandShape
    {
        /// <summary>No figure: <see cref="Core.Island.Forge.IslandRecipe.Compactness" /> alone shapes the outline.</summary>
        Blob,

        /// <summary>Stretched along one axis.</summary>
        Long,

        /// <summary>A crescent around one deep bay.</summary>
        Crescent,

        /// <summary>A round core with three or four peninsulas.</summary>
        Peninsulas,

        /// <summary>Two lobes joined by an isthmus.</summary>
        Twin
    }
}
