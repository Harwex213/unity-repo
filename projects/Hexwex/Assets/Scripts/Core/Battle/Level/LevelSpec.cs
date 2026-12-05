using System.Collections.Generic;

namespace Hexwex.Core.Battle.Level
{
    public sealed class LevelSpec
    {
        /// <summary>Multiplier on monster hp and damage.</summary>
        public double Growth;

        public List<IslandSpec> Islands;

        /// <summary>The player's mana when the battle begins. The skills spend it.</summary>
        public int Mana;

        public List<Unit> Roster;
        public int Tier;
    }
}