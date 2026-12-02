namespace Hexwex.Core.Economy.Slot
{
    public enum SlotEffectKind
    {
        /// <summary>The meter drops by a seeded amount in <c>Min..Max</c>.</summary>
        Meter,
        Gain,

        /// <summary>Takes <c>Percent</c> of a resource, at least <c>Min</c> while the pool has any.</summary>
        Loss,

        /// <summary>Healthy people go mad. Never more than the population.</summary>
        Madness,
        Deaths,
        Army,

        /// <summary>Random built hexes take more toxicity, never past the dead mark.</summary>
        Pollute,

        /// <summary>The most toxic hexes lose toxicity.</summary>
        Cleanse,

        /// <summary>The worm eats one building (never the stronghold) and poisons its hex.</summary>
        Worm
    }
}