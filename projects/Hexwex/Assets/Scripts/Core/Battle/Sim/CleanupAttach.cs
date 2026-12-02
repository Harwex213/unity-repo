using System;
using System.Collections.Generic;
using Hexwex.Core.Battle.Level;
using Hexwex.Core.Common;

namespace Hexwex.Core.Battle.Sim
{
    /// <summary>
    ///     Snapping a cleared island onto the player's island
    ///     (<c>core/cleanup-attach.ts</c>). Islands never rotate, so both hex lattices
    ///     share one orientation: the only freedom is an axial translation. The snap
    ///     rounds the islands' relative position to the nearest lattice translation,
    ///     then tries its six neighbours too and keeps the one with the fewest
    ///     clashing hexes. Clashing hexes are dropped, and so is any new hex that
    ///     would not connect to the island: the island stays one piece.
    /// </summary>
    public static class CleanupAttach
    {
        /// <summary>Cube rounding: the lattice cell that contains a fractional axial point.</summary>
        public static Axial RoundAxial(double q, double r)
        {
            var s = -q - r;
            var rq = JsMath.Round(q);
            var rr = JsMath.Round(r);
            var rs = JsMath.Round(s);
            var dq = Math.Abs(rq - q);
            var dr = Math.Abs(rr - r);
            var ds = Math.Abs(rs - s);

            if (dq > dr && dq > ds)
                rq = -rr - rs;
            else if (dr > ds) rr = -rq - rs;

            return new Axial(rq, rr);
        }

        /// <summary>
        ///     Where a joining island fits. <c>dx, dy</c> is its origin relative to the
        ///     player island's origin. Returns <c>null</c> when no hex of it would connect.
        /// </summary>
        public static AttachPlan Plan(IReadOnlyList<CleanupHex> baseHexes, IReadOnlyList<CleanupHex> joining, double dx,
            double dy)
        {
            var taken = new HashSet<Axial>();
            foreach (var hex in baseHexes) taken.Add(new Axial(hex.Q, hex.R));

            // Fractional axial coordinates of the pixel offset (pointy-top).
            var fractionQ = (Math.Sqrt(3) / 3 * dx - dy / 3) / HexMath.HexSize;
            var fractionR = 2.0 / 3 * dy / HexMath.HexSize;
            var center = RoundAxial(fractionQ, fractionR);
            var candidates = new List<Axial> { center };
            foreach (var step in HexMath.Directions) candidates.Add(new Axial(center.Q + step.Q, center.R + step.R));

            var offset = center;
            var bestScore = double.PositiveInfinity;

            foreach (var candidate in candidates)
            {
                var clashes = 0;
                foreach (var hex in joining)
                    if (taken.Contains(new Axial(hex.Q + candidate.Q, hex.R + candidate.R)))
                        clashes += 1;

                HexMath.HexToPixel(candidate.Q, candidate.R, HexMath.HexSize, out var atX, out var atY);
                // A clash costs more than any distance, so the cleanest fit wins first.
                var score = clashes * 1e6 + CleanupMath.Hypot(atX - dx, atY - dy);
                if (score < bestScore)
                {
                    offset = candidate;
                    bestScore = score;
                }
            }

            var free = new Dictionary<Axial, int>();
            var freeOrder = new List<Axial>();
            for (var index = 0; index < joining.Count; index += 1)
            {
                var cell = new Axial(joining[index].Q + offset.Q, joining[index].R + offset.R);
                if (!taken.Contains(cell))
                {
                    free[cell] = index;
                    freeOrder.Add(cell);
                }
            }

            // Keep only the new hexes that the old island reaches through new hexes.
            var reached = new HashSet<Axial>();
            var queue = new List<Axial>();
            foreach (var cell in freeOrder)
            foreach (var step in HexMath.Directions)
                if (taken.Contains(new Axial(cell.Q + step.Q, cell.R + step.R)))
                {
                    reached.Add(cell);
                    queue.Add(cell);

                    break;
                }

            for (var head = 0; head < queue.Count; head += 1)
            {
                var cell = queue[head];
                foreach (var step in HexMath.Directions)
                {
                    var next = new Axial(cell.Q + step.Q, cell.R + step.R);
                    if (free.ContainsKey(next) && reached.Add(next)) queue.Add(next);
                }
            }

            var kept = new List<int>();
            foreach (var cell in freeOrder)
                if (reached.Contains(cell))
                    kept.Add(free[cell]);

            if (kept.Count == 0) return null;

            return new AttachPlan
                { OffsetQ = offset.Q, OffsetR = offset.R, Kept = kept, Dropped = joining.Count - kept.Count };
        }
    }
}