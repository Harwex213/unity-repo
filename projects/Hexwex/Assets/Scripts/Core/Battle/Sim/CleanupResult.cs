using System.Collections.Generic;
using Hexwex.Core.Battle.Level;

namespace Hexwex.Core.Battle.Sim
{
    public sealed class CleanupResult
    {
        public List<AnnexedHex> Annexed;

        /// <summary>Cleared islands that joined the player's island.</summary>
        public int AttachedIslands;

        public int ClearedIslands;

        /// <summary>Hexes of the player's island destroyed in battle, by id. They leave the island.</summary>
        public List<string> DestroyedHexIds;

        public int Kills;
        public List<Unit> Lost;
        public int ManaSpent;
        public CleanupOutcome Outcome;
        public int Razed;

        /// <summary>Every structure of the player's island after the battle.</summary>
        public List<StructureResult> Structures;

        public List<Unit> Survivors;
        public int TotalIslands;
    }
}