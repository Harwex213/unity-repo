namespace Hexwex.Core.Battle.Sim
{
    /// <summary>
    ///     Active: guarded by monsters. Cleared: an empty husk that floats free until
    ///     the player docks it. Attached: it joined the player's island. Lost: it
    ///     drifted off before anyone docked it.
    /// </summary>
    public enum IslandState
    {
        Active,
        Cleared,
        Attached,
        Lost
    }
}