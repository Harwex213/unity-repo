using System.Collections.Generic;
using Hexwex.Core.Common;
using Hexwex.Core.Island;

namespace Hexwex.Core.Model
{
    public sealed class HexTile
    {
        private BuildingId? _building;

        public BiomeId Biome;

        /// <summary>The modules in the slots of the building, in the order they were installed.</summary>
        public readonly List<ModuleId> Modules = new();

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

        /// <summary>What is built on the hex. The modules belong to the building: they go when it does.</summary>
        public BuildingId? Building
        {
            get => _building;
            set
            {
                if (_building != value) Modules.Clear();

                _building = value;
            }
        }

        public Axial Axial => new(Q, R);
    }
}