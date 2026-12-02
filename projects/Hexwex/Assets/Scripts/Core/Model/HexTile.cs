using Hexwex.Core.Common;
using Hexwex.Core.Island;

namespace Hexwex.Core.Model
{
    public sealed class HexTile
    {
        public BiomeId Biome;
        public BuildingId? Building;
        public int DamagedHp;

        /// <summary>
        ///     Battle damage of what stands on the hex. It names what it belongs to, so
        ///     a new building on the hex starts at full health. <c>null</c> means full health.
        /// </summary>
        public StructureKind? DamagedKind;

        /// <summary><c>q,r</c> as a string.</summary>
        public string Id;

        public int Q;
        public int R;

        /// <summary>Accumulated toxicity of the hex, in percent, 0..100.</summary>
        public int Toxicity;

        /// <summary>People who work in the building on the hex. They are part of the population. See <see cref="Population" />.</summary>
        public int Workers;

        public Axial Axial => new(Q, R);
    }
}