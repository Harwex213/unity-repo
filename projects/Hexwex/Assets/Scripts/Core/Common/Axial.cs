using System;

namespace Hexwex.Core.Common
{
    /// <summary>An axial hex coordinate: <c>Q</c> to the right, <c>R</c> down-right.</summary>
    public readonly struct Axial : IEquatable<Axial>
    {
        public readonly int Q;
        public readonly int R;

        public Axial(int q, int r)
        {
            Q = q;
            R = r;
        }

        public bool Equals(Axial other)
        {
            return Q == other.Q && R == other.R;
        }

        public override bool Equals(object obj)
        {
            return obj is Axial other && Equals(other);
        }

        public override int GetHashCode()
        {
            return unchecked((Q * 397) ^ R);
        }

        public override string ToString()
        {
            return HexMath.HexId(Q, R);
        }
    }
}