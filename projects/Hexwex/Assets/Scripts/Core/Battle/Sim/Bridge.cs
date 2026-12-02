namespace Hexwex.Core.Battle.Sim
{
    public readonly struct Bridge
    {
        public readonly int A;
        public readonly int B;
        public readonly int HexA;
        public readonly int HexB;

        public Bridge(int a, int b, int hexA, int hexB)
        {
            A = a;
            B = b;
            HexA = hexA;
            HexB = hexB;
        }
    }
}