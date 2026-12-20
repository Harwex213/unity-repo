namespace Hexwex.Core.Model
{
    /// <summary>What can stand on a hex and take damage: a building or the stronghold.</summary>
    public enum StructureKind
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
        CyberpsychoGhetto,
        // Last, so a building id casts to its kind.
        Stronghold
    }
}