using Hexwex.Core.Battle.Level;

namespace Hexwex.Core.Battle.Sim
{
    public struct SimEvent
    {
        public SimEventType Type;
        public double X;
        public double Y;
        public int Amount;
        public CleanupSide Side;

        /// <summary>The island of a cleared, attached, lost or crumble event.</summary>
        public int Island;

        /// <summary>The hexes that joined, for an attached event.</summary>
        public int Joined;
    }
}