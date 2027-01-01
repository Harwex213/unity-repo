using Hexwex.Core.Catalog;
using Hexwex.Core.Model;

namespace Hexwex.Core.Battle.Level
{
    /// <summary>One hex of a level island, in the island's own axial coordinates.</summary>
    public sealed class CleanupHex
    {
        /// <summary>The turret module of the building, or <c>null</c>.</summary>
        public ModuleAttack Attack;

        public BiomeId Biome;
        public BuildingId? Building;
        public bool Dead;

        /// <summary>Hit points of the building or stronghold on the hex. 0 and 0 for an empty hex.</summary>
        public int Hp;

        public string Id;
        public int MaxHp;

        /// <summary>The tripwire module of the building, or <c>null</c>.</summary>
        public ModuleAttack Mine;

        public int Q;
        public int R;
        public bool Stronghold;
        public int Toxicity;

        public CleanupHex Clone()
        {
            return (CleanupHex)MemberwiseClone();
        }
    }
}