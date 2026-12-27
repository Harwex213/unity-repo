using System;
using Hexwex.Core.Common;

namespace Hexwex.Core.Island.Forge
{
    /// <summary>
    ///     The figure behind an <see cref="IslandShape" />, turned by a random angle and
    ///     scaled so that it holds about as many hexes as the island has. The outline
    ///     is pulled to stay inside it, not cut by it.
    /// </summary>
    public sealed class ShapeMask
    {
        /// <summary>The area of a hex whose radius is 1.</summary>
        private const double HexArea = 2.598;

        /// <summary>How fast a hex outside the figure loses its chances. It has to beat the pull of compactness.</summary>
        private const double Falloff = 45;

        private readonly double _angle;
        private readonly int _arms;
        private readonly double _radius;
        private readonly IslandShape _shape;

        public ShapeMask(IslandShape shape, int size, Rng rng)
        {
            _shape = shape;
            _radius = Math.Sqrt(size * HexArea / Math.PI);
            if (shape == IslandShape.Blob) return;

            _angle = rng.Next() * Math.PI * 2;
            if (shape == IslandShape.Peninsulas) _arms = rng.RandomInt(3, 4);
        }

        /// <summary>1 inside the figure, falling to 0 away from it.</summary>
        public double Weight(Axial cell)
        {
            if (_shape == IslandShape.Blob) return 1;

            return Math.Exp(-Falloff * Math.Max(0, Reach(cell) - 1));
        }

        /// <summary>Up to 1 inside the figure, more outside.</summary>
        private double Reach(Axial cell)
        {
            HexMath.HexToPixel(cell.Q, cell.R, 1, out var x, out var y);
            // Along and across the figure's axis, in radii of a round island of the same size.
            var u = (x * Math.Cos(_angle) + y * Math.Sin(_angle)) / _radius;
            var v = (y * Math.Cos(_angle) - x * Math.Sin(_angle)) / _radius;

            switch (_shape)
            {
                case IslandShape.Long:
                    return Length(u / 1.9, v / 0.55);

                case IslandShape.Crescent:
                    // A disc with a round bay bitten out of one side. The origin is in its thick part.
                    var disc = Length(u - 0.75, v) / 1.45;
                    var bay = 1.1 - Length(u - 1.3, v);

                    return Math.Max(disc, bay > 0 ? 1 + bay * 2 : 0);

                case IslandShape.Peninsulas:
                    var arm = 0.5 + 0.5 * Math.Cos(Math.Atan2(v, u) * _arms);

                    return Length(u, v) / (0.72 + 0.75 * arm * arm);

                case IslandShape.Twin:
                    var lobe = Math.Min(Length(u - 0.95, v), Length(u + 0.95, v)) / 0.7;
                    var isthmus = Math.Abs(u) < 0.95 ? Math.Abs(v) / 0.2 : double.MaxValue;

                    return Math.Min(lobe, isthmus);

                default:
                    return 0;
            }
        }

        private static double Length(double x, double y)
        {
            return Math.Sqrt(x * x + y * y);
        }
    }
}
