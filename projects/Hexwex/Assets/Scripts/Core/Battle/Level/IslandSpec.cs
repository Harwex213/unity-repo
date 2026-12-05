using System.Collections.Generic;

namespace Hexwex.Core.Battle.Level
{
    public sealed class IslandSpec
    {
        public IslandBehavior Behavior;

        /// <summary>Monsters that start on the island. Empty for the player's island.</summary>
        public List<Enemy> Garrison = new();

        public List<CleanupHex> Hexes;
        public string Id;
        public string Label;
        public CleanupSide Side;

        /// <summary>World position of the island's axial origin.</summary>
        public double X;

        public double Y;
    }
}