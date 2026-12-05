using Hexwex.Core.Model;

namespace Hexwex.Core.Economy.Slot
{
    /// <summary>
    ///     One step of an event. The numbers are the rule; the catalog text only
    ///     describes them. Every step is applied in order on the same seeded stream.
    /// </summary>
    public sealed class SlotEffect
    {
        public int Amount;
        public int Count;
        public int Hexes;
        public SlotEffectKind Kind;
        public int Max;
        public int Min;
        public int Pct;
        public int Percent;
        public ResourceId Resource;

        public static SlotEffect Meter(int min, int max)
        {
            return new SlotEffect { Kind = SlotEffectKind.Meter, Min = min, Max = max };
        }

        public static SlotEffect Gain(ResourceId resource, int amount)
        {
            return new SlotEffect { Kind = SlotEffectKind.Gain, Resource = resource, Amount = amount };
        }

        public static SlotEffect Loss(ResourceId resource, int percent, int min)
        {
            return new SlotEffect { Kind = SlotEffectKind.Loss, Resource = resource, Percent = percent, Min = min };
        }

        public static SlotEffect Madness(int count)
        {
            return new SlotEffect { Kind = SlotEffectKind.Madness, Count = count };
        }

        public static SlotEffect Deaths(int count)
        {
            return new SlotEffect { Kind = SlotEffectKind.Deaths, Count = count };
        }

        public static SlotEffect Army(int count)
        {
            return new SlotEffect { Kind = SlotEffectKind.Army, Count = count };
        }

        public static SlotEffect Pollute(int hexes, int pct)
        {
            return new SlotEffect { Kind = SlotEffectKind.Pollute, Hexes = hexes, Pct = pct };
        }

        public static SlotEffect Cleanse(int hexes, int pct)
        {
            return new SlotEffect { Kind = SlotEffectKind.Cleanse, Hexes = hexes, Pct = pct };
        }

        public static SlotEffect Worm(int pct)
        {
            return new SlotEffect { Kind = SlotEffectKind.Worm, Pct = pct };
        }
    }
}