using Hexwex.Core.Battle.Level;

namespace Hexwex.Core.Battle.Sim
{
    public sealed class SimProjectile
    {
        public double Age;
        public double Damage;
        public bool Done;
        public double Duration;
        public double FromX;
        public double FromY;
        public Projectile Kind;
        public double Px;
        public double Py;
        public CleanupSide Side;
        public int TargetId;
        public double TargetX;
        public double TargetY;
        public double X;
        public double Y;
    }
}