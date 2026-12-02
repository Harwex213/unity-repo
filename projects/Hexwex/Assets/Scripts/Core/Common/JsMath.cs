using System;

namespace Hexwex.Core.Common
{
    /// <summary>The JavaScript number rules the prototype's formulas rely on.</summary>
    public static class JsMath
    {
        /// <summary>
        ///     <c>Math.round</c>: a half rounds up. <c>System.Math.Round</c> rounds a
        ///     half to even, which would change yields and toxicity.
        /// </summary>
        public static int Round(double value)
        {
            return (int)Math.Floor(value + 0.5);
        }
    }
}