using System;
using Hexwex.Core.Catalog;
using Hexwex.Core.Island;
using Hexwex.Core.Model;

namespace Hexwex.Core.Economy
{
    /// <summary>
    ///     The die that stands on a hex (<c>core/dice.ts</c>): a building's die on its
    ///     biome, or the stronghold's die. Everything that asks "what does this hex
    ///     roll" asks <see cref="On" />.
    /// </summary>
    public sealed class HexDie
    {
        /// <summary>What the hex pays every tax phase on top of the roll. Empty for a building.</summary>
        public AlwaysYield[] AlwaysYields = Array.Empty<AlwaysYield>();

        public string ArtName;

        /// <summary>Index of the face the biome adds, or -1 when the die has none.</summary>
        public int BiomeFaceIndex;

        public Face[] Faces;
        public string Label;
        public HexDieSource Source;

        public static HexDie On(Player player, HexTile hex)
        {
            if (Stronghold.IsStrongholdHex(player, hex.Id))
            {
                // Ruins left by a lost battle roll nothing until they are repaired.
                if (StructureHp.IsRuinedStronghold(player, hex)) return null;

                return new HexDie
                {
                    Source = HexDieSource.Stronghold,
                    Label = Stronghold.Label,
                    ArtName = Stronghold.ArtName,
                    Faces = Stronghold.Faces,
                    BiomeFaceIndex = -1,
                    AlwaysYields = Stronghold.AlwaysYields
                };
            }

            if (!hex.Building.HasValue) return null;

            var building = Buildings.Get(hex.Building.Value);
            var faces = Buildings.FacesOn(building, hex.Biome);
            // A booster or a defence stands without a die.
            if (faces.Length == 0) return null;

            return new HexDie
            {
                Source = HexDieSource.Building,
                Label = building.Label,
                ArtName = building.ArtName,
                Faces = faces,
                BiomeFaceIndex = Buildings.BiomeFaceIndexOn(building, hex.Biome)
            };
        }
    }
}