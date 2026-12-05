using System.Collections.Generic;

namespace Hexwex.Core.Battle.Sim
{
    /// <summary>Where a joining island fits on the player's island.</summary>
    public sealed class AttachPlan
    {
        /// <summary>How many of its hexes were dropped (clash or no connection).</summary>
        public int Dropped;

        /// <summary>Indices of the joining island's hexes that join, in its own order.</summary>
        public List<int> Kept;

        /// <summary>Axial translation from the joining island's frame to the player's frame.</summary>
        public int OffsetQ;

        public int OffsetR;
    }
}