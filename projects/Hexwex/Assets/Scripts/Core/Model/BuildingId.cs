namespace Hexwex.Core.Model
{
    /// <summary>
    ///     The seven buildings of the spec, the central converter that ends the game, and
    ///     the buildings the Ostrov config added after them. The numbers of a building come
    ///     from that config (<see cref="Hexwex.Core.Catalog.BuildingConfig" />); the id is
    ///     here, so a new building of the config needs one line in this list.
    ///     <see cref="StructureKind" /> repeats this order.
    /// </summary>
    public enum BuildingId
    {
        Converter,
        Farm,
        Mine,
        Sawmill,
        Village,
        MasonsGuild,
        Observatory,
        University,
        SurvivorsOutpost,
        WaterTower,
        Forge,
        ElectricStation,
        ArtilleryTower,
        Barricades,
        CyberpsychoGhetto
    }
}