using Hexwex.Core.Localization;
using Hexwex.Core.Model;

namespace Hexwex.Core.Catalog
{
    /// <summary>
    ///     A faction. Its texts are in the <c>faction</c> table under
    ///     <c>faction.&lt;key&gt;.*</c>, read when shown.
    /// </summary>
    public sealed class Faction
    {
        /// <summary>
        ///     The game biomes the faction settles in. The lore also names places the
        ///     game has no biome for (coasts, ruins, coves), so those are left out here
        ///     and covered by the island-size rules in <see cref="Factions.Pick" />.
        /// </summary>
        public BiomeId[] Biomes;

        public FactionId Id;

        /// <summary>The prototype's id, which also names the icon (<c>Icons/faction_&lt;key&gt;</c>) and the texts.</summary>
        public string Key;

        public string Name => Loc.T("faction." + Key + ".name");

        /// <summary>A few words under the name.</summary>
        public string Tagline => Loc.T("faction." + Key + ".tagline");

        /// <summary>The opening paragraph of the lore.</summary>
        public string Summary => Loc.T("faction." + Key + ".summary");

        /// <summary>The lore bullets, in the order of the design text.</summary>
        public string[] Lore => Loc.Lines("faction." + Key + ".lore");

        public string Strength => Loc.T("faction." + Key + ".strength");

        public string Weakness => Loc.T("faction." + Key + ".weakness");

        public string Icon => "faction_" + Key;
    }
}
