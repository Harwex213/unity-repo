namespace Hexwex.Core.Globe
{
    /// <summary>
    ///     - <c>Void</c>: clouds over the sea. Passable, nothing in it.
    ///     - <c>Island</c>: wild islands with monsters. Flying in activates them, and
    ///     the cleanup phase fights them.
    ///     - <c>Settlement</c>: a neutral town. Passable, no effect yet.
    /// </summary>
    public enum CellKind
    {
        Void,
        Island,
        Settlement
    }
}