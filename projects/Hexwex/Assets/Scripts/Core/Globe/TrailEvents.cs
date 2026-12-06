using System;
using System.Collections.Generic;
using Hexwex.Core.Common;

namespace Hexwex.Core.Globe
{
    /// <summary>
    ///     The toxic trail a player leaves in a world cell never fades, and the spec
    ///     lets it throw negative events at them — or nothing at all
    ///     (<c>core/trail-events.ts</c>).
    /// </summary>
    public static class TrailEvents
    {
        /// <summary>The trail worth one percentage point of event chance.</summary>
        private const int TrailPerChancePoint = 8;

        private const double MaxEventChance = 0.6;

        private static readonly IReadOnlyList<TrailEvent> All = new[]
        {
            new TrailEvent(TrailEventId.Bandits),
            new TrailEvent(TrailEventId.Undead),
            new TrailEvent(TrailEventId.Madness),
            new TrailEvent(TrailEventId.Worm)
        };

        public static double EventChance(int trail)
        {
            return Math.Min(MaxEventChance, trail / (TrailPerChancePoint * 100.0));
        }

        /// <summary>Rolls the trail. Most turns it gives back nothing, as the spec allows.</summary>
        public static TrailEvent Roll(int trail, Rng rng)
        {
            return rng.Next() > EventChance(trail) ? null : rng.Pick(All);
        }
    }
}