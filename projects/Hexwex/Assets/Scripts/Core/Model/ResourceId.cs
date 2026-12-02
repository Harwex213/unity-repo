namespace Hexwex.Core.Model
{
    /// <summary>
    ///     Everything the resources panel shows. The first eight can stand on a die.
    ///     Power is paid by the stronghold, and the mad are the negative resource.
    ///     Toxicity is not a resource: it lives on the hexes and in the meter.
    /// </summary>
    public enum ResourceId
    {
        Food,
        Stone,
        Wood,
        Population,
        Hammers,
        Science,
        Scouting,
        Mana,
        Power,
        Mad
    }
}