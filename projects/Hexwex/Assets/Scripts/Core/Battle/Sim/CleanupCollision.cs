using System;
using System.Collections.Generic;
using Hexwex.Core.Battle.Level;
using Hexwex.Core.Common;

namespace Hexwex.Core.Battle.Sim
{
    /// <summary>
    ///     Hex-level collision between the islands of the cleanup phase
    ///     (<c>core/cleanup-collision.ts</c>). Islands never rotate, so every hex of
    ///     every island has the same orientation. Two such hexes overlap exactly when
    ///     their centres overlap on all three edge normals. That makes the separating
    ///     axis test exact and cheap: three dot products.
    /// </summary>
    public static class CleanupCollision
    {
        /// <summary>Two facing hexes of two islands closer than this are a bridge for units.</summary>
        public const double BridgeGap = 12;

        /// <summary>How much of the sideways slip two docked islands lose per tick.</summary>
        private const double DockFriction = 0.3;

        private const int SolverIterations = 4;

        /// <summary>Distance from a hex centre to the middle of an edge.</summary>
        public static readonly double HexInradius = HexMath.HexSize * Math.Sqrt(3) / 2;

        /// <summary>Distance between two neighbouring hex centres.</summary>
        public static readonly double HexStep = HexMath.HexSize * Math.Sqrt(3);

        /// <summary>A pointy-top hex has its edges facing 0°, 60° and 120°.</summary>
        private static readonly double[] AxisX =
            { Math.Cos(0), Math.Cos(60 * Math.PI / 180), Math.Cos(120 * Math.PI / 180) };

        private static readonly double[] AxisY =
            { Math.Sin(0), Math.Sin(60 * Math.PI / 180), Math.Sin(120 * Math.PI / 180) };

        /// <summary>A bridge must join hexes that face each other, not two hexes a step apart.</summary>
        private static readonly double BridgeMaxCenterDistance = HexStep * 1.2;

        /// <summary>Islands farther apart than their radii plus this skip the hex pass.</summary>
        private static readonly double BroadphaseMargin = HexStep;

        /// <summary>
        ///     The signed gap between two hexes with centre offset (dx, dy). Negative is
        ///     an overlap. <paramref name="axis" /> is the edge normal of the best separating axis.
        /// </summary>
        public static double HexGap(double dx, double dy, out int axis)
        {
            var best = double.NegativeInfinity;
            axis = 0;

            for (var index = 0; index < 3; index += 1)
            {
                var separation = Math.Abs(dx * AxisX[index] + dy * AxisY[index]) - HexInradius * 2;
                if (separation > best)
                {
                    best = separation;
                    axis = index;
                }
            }

            return best;
        }

        /// <summary>
        ///     Pushes overlapping islands apart and kills the part of their velocity that
        ///     drives them into each other. The push is split by inverse mass, so a big
        ///     island shoves a small one. Docked islands also lose some sideways slip, so
        ///     they stay docked instead of sliding off each other.
        /// </summary>
        public static void Solve(IReadOnlyList<Body> bodies)
        {
            for (var iteration = 0; iteration < SolverIterations; iteration += 1)
            {
                var touched = false;

                for (var i = 0; i < bodies.Count; i += 1)
                {
                    var a = bodies[i];
                    if (!a.Solid) continue;

                    for (var j = i + 1; j < bodies.Count; j += 1)
                    {
                        var b = bodies[j];
                        if (!b.Solid || !NearEnough(a, b)) continue;

                        var invA = a.Anchored && !b.Anchored ? 0 : a.InvMass;
                        var invB = b.Anchored && !a.Anchored ? 0 : b.InvMass;
                        var invSum = invA + invB;
                        if (invSum == 0) continue;

                        if (!DeepestOverlap(a, b, out var depth, out var normalX, out var normalY)) continue;

                        touched = true;
                        a.X -= normalX * depth * (invA / invSum);
                        a.Y -= normalY * depth * (invA / invSum);
                        b.X += normalX * depth * (invB / invSum);
                        b.Y += normalY * depth * (invB / invSum);

                        var relX = b.Vx - a.Vx;
                        var relY = b.Vy - a.Vy;
                        var closing = relX * normalX + relY * normalY;
                        if (closing < 0)
                        {
                            var impulse = -closing / invSum;
                            a.Vx -= impulse * normalX * invA;
                            a.Vy -= impulse * normalY * invA;
                            b.Vx += impulse * normalX * invB;
                            b.Vy += impulse * normalY * invB;
                        }

                        if (iteration == 0)
                        {
                            var slipX = relX - closing * normalX;
                            var slipY = relY - closing * normalY;
                            var impulse = DockFriction / invSum;
                            a.Vx += slipX * impulse * invA;
                            a.Vy += slipY * impulse * invA;
                            b.Vx -= slipX * impulse * invB;
                            b.Vy -= slipY * impulse * invB;
                        }
                    }
                }

                if (!touched) break;
            }
        }

        /// <summary>
        ///     Every pair of facing hexes of two islands that nearly touch. Units walk
        ///     across these. Also gives the smallest gap of each nearby island pair.
        /// </summary>
        public static void FindBridges(IReadOnlyList<Body> bodies, List<Bridge> bridges, List<PairDistance> distances)
        {
            bridges.Clear();
            distances.Clear();

            for (var a = 0; a < bodies.Count; a += 1)
            {
                var bodyA = bodies[a];
                if (!bodyA.Solid) continue;

                for (var b = a + 1; b < bodies.Count; b += 1)
                {
                    var bodyB = bodies[b];
                    if (!bodyB.Solid) continue;

                    var dx = bodyB.X + bodyB.CenterX - (bodyA.X + bodyA.CenterX);
                    var dy = bodyB.Y + bodyB.CenterY - (bodyA.Y + bodyA.CenterY);
                    var centerGap = CleanupMath.Hypot(dx, dy) - bodyA.Radius - bodyB.Radius;
                    // Far islands still get a rough gap, so units can rally toward them.
                    if (centerGap > BroadphaseMargin * 6)
                    {
                        distances.Add(new PairDistance(a, b, centerGap));

                        continue;
                    }

                    var smallest = double.PositiveInfinity;

                    for (var i = 0; i < bodyA.LocalX.Length; i += 1)
                    {
                        var ax = bodyA.X + bodyA.LocalX[i];
                        var ay = bodyA.Y + bodyA.LocalY[i];

                        for (var j = 0; j < bodyB.LocalX.Length; j += 1)
                        {
                            var hx = bodyB.X + bodyB.LocalX[j] - ax;
                            var hy = bodyB.Y + bodyB.LocalY[j] - ay;
                            var gap = HexGap(hx, hy, out _);
                            smallest = Math.Min(smallest, gap);

                            if (gap < BridgeGap && CleanupMath.Hypot(hx, hy) < BridgeMaxCenterDistance)
                                bridges.Add(new Bridge(a, b, i, j));
                        }
                    }

                    distances.Add(new PairDistance(a, b, smallest));
                }
            }
        }

        private static bool NearEnough(Body a, Body b)
        {
            var dx = b.X + b.CenterX - (a.X + a.CenterX);
            var dy = b.Y + b.CenterY - (a.Y + a.CenterY);

            return CleanupMath.Hypot(dx, dy) < a.Radius + b.Radius + BroadphaseMargin;
        }

        /// <summary>The deepest overlap between two bodies. Returns <c>false</c> when they do not touch.</summary>
        private static bool DeepestOverlap(Body a, Body b, out double depth, out double normalX, out double normalY)
        {
            depth = 0;
            normalX = 0;
            normalY = 0;

            for (var i = 0; i < a.LocalX.Length; i += 1)
            {
                var ax = a.X + a.LocalX[i];
                var ay = a.Y + a.LocalY[i];

                for (var j = 0; j < b.LocalX.Length; j += 1)
                {
                    var dx = b.X + b.LocalX[j] - ax;
                    var dy = b.Y + b.LocalY[j] - ay;
                    var gap = HexGap(dx, dy, out var axis);
                    if (-gap > depth)
                    {
                        double sign = dx * AxisX[axis] + dy * AxisY[axis] >= 0 ? 1 : -1;
                        depth = -gap;
                        normalX = AxisX[axis] * sign;
                        normalY = AxisY[axis] * sign;
                    }
                }
            }

            return depth > 0;
        }
    }
}