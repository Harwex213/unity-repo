namespace Hexwex.Core.Battle.Level
{
    /// <summary>Centre of an island's hexes and the distance from it to its farthest corner.</summary>
    public readonly struct IslandExtent
    {
        public readonly double Cx;
        public readonly double Cy;
        public readonly double Radius;

        public IslandExtent(double cx, double cy, double radius)
        {
            Cx = cx;
            Cy = cy;
            Radius = radius;
        }
    }
}