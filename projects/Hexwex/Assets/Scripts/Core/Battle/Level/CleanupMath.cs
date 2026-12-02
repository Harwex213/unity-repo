using System;

namespace Hexwex.Core.Battle.Level
{
    public static class CleanupMath
    {
        public static double Hypot(double x, double y)
        {
            return Math.Sqrt(x * x + y * y);
        }
    }
}