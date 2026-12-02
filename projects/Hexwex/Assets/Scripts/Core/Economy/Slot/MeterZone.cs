namespace Hexwex.Core.Economy.Slot
{
    public readonly struct MeterZone
    {
        public readonly int Level;
        public readonly int From;
        public readonly int To;
        public readonly string Label;

        /// <summary>The status line under the meter's counter.</summary>
        public readonly string Status;

        public MeterZone(int level, int from, int to, string label, string status)
        {
            Level = level;
            From = from;
            To = to;
            Label = label;
            Status = status;
        }
    }
}