using System.Collections.Generic;
using Hexwex.Core.Model;

namespace Hexwex.Core.Battle.Level
{
    public sealed class LevelSetup
    {
        /// <summary>The cell is the boss's lair: the level is its one big island.</summary>
        public bool Boss;

        public BiomeId CellBiome;

        /// <summary>Enemy islands waiting in the cell. Zero for a cleared cell.</summary>
        public int IslandCount;

        public Player Player;
        public List<Unit> Roster;
        public int ToxicTrail;
        public int Turn;
    }
}