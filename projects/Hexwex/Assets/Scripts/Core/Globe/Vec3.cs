using System;

namespace Hexwex.Core.Globe
{
    /// <summary>A point of the unit sphere, in the prototype's right-handed axes.</summary>
    public readonly struct Vec3
    {
        public readonly double X;
        public readonly double Y;
        public readonly double Z;

        public Vec3(double x, double y, double z)
        {
            X = x;
            Y = y;
            Z = z;
        }

        public static Vec3 operator +(Vec3 a, Vec3 b)
        {
            return new Vec3(a.X + b.X, a.Y + b.Y, a.Z + b.Z);
        }

        public static Vec3 operator -(Vec3 a, Vec3 b)
        {
            return new Vec3(a.X - b.X, a.Y - b.Y, a.Z - b.Z);
        }

        public static Vec3 operator *(Vec3 v, double k)
        {
            return new Vec3(v.X * k, v.Y * k, v.Z * k);
        }

        public static double Dot(Vec3 a, Vec3 b)
        {
            return a.X * b.X + a.Y * b.Y + a.Z * b.Z;
        }

        public static Vec3 Cross(Vec3 a, Vec3 b)
        {
            return new Vec3(a.Y * b.Z - a.Z * b.Y, a.Z * b.X - a.X * b.Z, a.X * b.Y - a.Y * b.X);
        }

        public Vec3 Normalized()
        {
            var length = Hypot(X, Y, Z);
            if (length == 0) length = 1;

            return new Vec3(X / length, Y / length, Z / length);
        }

        /// <summary>
        ///     <c>Math.hypot</c> as V8 computes it: scaled by the largest term and summed
        ///     with compensation. A plain square root of the sum can differ in the last
        ///     bit, and the land threshold is read from these coordinates.
        /// </summary>
        private static double Hypot(double x, double y, double z)
        {
            var ax = Math.Abs(x);
            var ay = Math.Abs(y);
            var az = Math.Abs(z);
            var max = Math.Max(ax, Math.Max(ay, az));
            if (max == 0) return 0;

            double sum = 0;
            double compensation = 0;
            Accumulate(ax / max, ref sum, ref compensation);
            Accumulate(ay / max, ref sum, ref compensation);
            Accumulate(az / max, ref sum, ref compensation);

            return Math.Sqrt(sum) * max;
        }

        private static void Accumulate(double n, ref double sum, ref double compensation)
        {
            var summand = n * n - compensation;
            var preliminary = sum + summand;
            compensation = preliminary - sum - summand;
            sum = preliminary;
        }
    }
}