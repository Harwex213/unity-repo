using System.Collections.Generic;

namespace Hexwex.Core.Economy.Slot
{
    public sealed class SlotSpin
    {
        public int BadCount;
        public SlotEvent Event;

        /// <summary>The reel the full meter forced to a skull, or -1.</summary>
        public int ForcedReel;

        public int Level;
        public List<SlotEffectLine> Lines;
        public int MeterAfter;
        public int MeterBefore;
        public SlotOutcome Outcome;
        public string PlayerId;
        public SlotSymbol[] Reels;
        public int Turn;
    }
}