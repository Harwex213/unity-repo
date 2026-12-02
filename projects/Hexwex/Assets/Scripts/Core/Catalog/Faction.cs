using Hexwex.Core.Model;

namespace Hexwex.Core.Catalog
{
    public sealed class Faction
    {
        /// <summary>
        ///     The game biomes the faction settles in. The lore also names places the
        ///     game has no biome for (coasts, ruins, coves), so those are left out here
        ///     and covered by the island-size rules in <see cref="Factions.Pick" />.
        /// </summary>
        public BiomeId[] Biomes;

        public FactionId Id;

        /// <summary>The prototype's id, which also names the icon (<c>Icons/faction_&lt;key&gt;</c>).</summary>
        public string Key;

        /// <summary>The lore bullets, in the order of the design text.</summary>
        public string[] Lore;

        public string Name;
        public string Strength;

        /// <summary>The opening paragraph of the lore.</summary>
        public string Summary;

        /// <summary>A few words under the name.</summary>
        public string Tagline;

        public string Weakness;

        public string Icon => "faction_" + Key;
    }
}