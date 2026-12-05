using System.Collections.Generic;
using Hexwex.Core.Battle.Level;

namespace Hexwex.Core.Battle.Sim
{
    public sealed class SimIsland
    {
        public IslandBehavior Behavior;
        public Body Body;
        public int GarrisonTotal;

        /// <summary>The player's island grows when another island joins it.</summary>
        public List<CleanupHex> Hexes;

        public double HomeX;
        public double HomeY;
        public string Id;
        public int Index;

        /// <summary>How many hexes joined the player's island, once attached.</summary>
        public int Joined;

        public string Label;
        public double MaxX;
        public double MaxY;

        /// <summary>The hexes' outer edges relative to the body position.</summary>
        public double MinX;

        public double MinY;

        /// <summary>The graph node of each hex, by hex index.</summary>
        public List<int> Nodes;

        /// <summary>The body position one tick ago, for the view to interpolate.</summary>
        public double Px;

        public double Py;

        /// <summary>Grows by one every time the hex set changes, so the view builds the island again.</summary>
        public int Shape;

        public CleanupSide Side;
        public IslandState State;
        public int StateTick;
        public double WobblePhase;

        public bool IsGone => State == IslandState.Attached || State == IslandState.Lost;

        public double CenterX => Body.X + Body.CenterX;

        public double CenterY => Body.Y + Body.CenterY;
    }
}