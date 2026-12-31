namespace Hexwex.Dev.Islands
{
    /// <summary>How an enemy recipe decides whether its islands sail at the player.</summary>
    public enum EnemyBehaviorMode
    {
        /// <summary>Rolled per island, with the game's chance for the tier.</summary>
        ByTier,
        Drift,
        Approach
    }
}
