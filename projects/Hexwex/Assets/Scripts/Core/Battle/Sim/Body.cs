namespace Hexwex.Core.Battle.Sim
{
    /// <summary>The collision view of an island. The sim owns these objects and mutates them.</summary>
    public sealed class Body
    {
        /// <summary>
        ///     An anchored body is not pushed by an unanchored one: a guarded enemy
        ///     island holds its ground against the player's island. Two anchored bodies
        ///     still push each other by mass.
        /// </summary>
        public bool Anchored;

        /// <summary>Centroid of the hexes, relative to the body position.</summary>
        public double CenterX;

        public double CenterY;

        /// <summary>Inverse mass. A heavier island shoves a lighter one further.</summary>
        public double InvMass;

        /// <summary>Hex centres relative to the body position. They grow when an island joins.</summary>
        public double[] LocalX;

        public double[] LocalY;

        /// <summary>Centroid to the farthest hex corner.</summary>
        public double Radius;

        /// <summary>A body that has joined another island, or drifted off, takes no part in collisions.</summary>
        public bool Solid = true;

        public double Vx;
        public double Vy;
        public double X;
        public double Y;
    }
}