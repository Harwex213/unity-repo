namespace Hexwex.Core.Island.Forge
{
    /// <summary>Whose island a recipe makes. It decides which of the recipe's rules apply.</summary>
    public enum IslandKind
    {
        /// <summary>Only land: size, shape, biomes, toxicity and buildings.</summary>
        Plain,

        /// <summary>A home island: it has a stronghold and a fair start around it.</summary>
        Player,

        /// <summary>A monsters' island of the clearing phase: it has a tier, a garrison, a behavior and structures.</summary>
        Enemy
    }
}
