namespace Hexwex.Core.Island
{
    /// <summary>How the population of a player splits up. See <see cref="Population" />.</summary>
    public readonly struct PopulationSplit
    {
        public readonly int Total;
        public readonly int Army;

        /// <summary>People in buildings.</summary>
        public readonly int Workers;

        public readonly int Idle;

        public PopulationSplit(int total, int army, int workers, int idle)
        {
            Total = total;
            Army = army;
            Workers = workers;
            Idle = idle;
        }
    }
}