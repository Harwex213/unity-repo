namespace Hexwex.Core.Battle.Sim
{
    public readonly struct PairDistance
    {
        public readonly int A;
        public readonly int B;

        /// <summary>Shortest gap between any two hexes of the two islands, by the SAT measure.</summary>
        public readonly double Gap;

        public PairDistance(int a, int b, double gap)
        {
            A = a;
            B = b;
            Gap = gap;
        }
    }
}