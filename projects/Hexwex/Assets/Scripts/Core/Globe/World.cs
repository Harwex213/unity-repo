using System;

namespace Hexwex.Core.Globe
{
    public sealed class World
    {
        public WorldCell[] Cells;

        /// <summary>The seed of the planet surface.</summary>
        public string Seed;

        /// <summary>The boss's lair, or <c>null</c> for a world without one.</summary>
        public WorldCell BossCell
        {
            get { return Array.Find(Cells, cell => cell.Boss); }
        }

        /// <summary>Cell ids are <c>c&lt;index&gt;</c>, so a lookup is an array read, not a search.</summary>
        public WorldCell Get(string cellId)
        {
            if (string.IsNullOrEmpty(cellId) || cellId[0] != 'c' ||
                !int.TryParse(cellId.Substring(1), out var index)) return null;

            return index >= 0 && index < Cells.Length ? Cells[index] : null;
        }
    }
}