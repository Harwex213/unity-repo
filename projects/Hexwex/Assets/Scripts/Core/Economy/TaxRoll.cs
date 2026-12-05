using Hexwex.Core.Model;

namespace Hexwex.Core.Economy
{
    public sealed class TaxRoll
    {
        public int BiomeFaceIndex;

        /// <summary>The face the phase will pay. Equals <c>RolledIndex</c> until power changes it.</summary>
        public int ChosenIndex;

        /// <summary>What stood on the hex at the roll. A plan never pays a die that changed.</summary>
        public StructureKind DieKey;

        public Face[] Faces;
        public string HexId;
        public int RolledIndex;
    }
}