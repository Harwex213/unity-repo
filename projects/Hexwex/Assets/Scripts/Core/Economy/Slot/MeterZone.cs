using Hexwex.Core.Localization;

namespace Hexwex.Core.Economy.Slot
{
    /// <summary>A zone of the toxicity meter. Its texts are in the <c>slot</c> table under <c>slot.zone.&lt;level&gt;.*</c>.</summary>
    public readonly struct MeterZone
    {
        public readonly int Level;
        public readonly int From;
        public readonly int To;

        public MeterZone(int level, int from, int to)
        {
            Level = level;
            From = from;
            To = to;
        }

        public string Label => Loc.T("slot.zone." + Level + ".name");

        /// <summary>The status line under the meter's counter.</summary>
        public string Status => Loc.T("slot.zone." + Level + ".status");
    }
}
