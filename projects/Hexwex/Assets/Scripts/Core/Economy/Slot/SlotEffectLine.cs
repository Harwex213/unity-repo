namespace Hexwex.Core.Economy.Slot
{
    /// <summary>One line of the event display: what really happened, with real numbers.</summary>
    public readonly struct SlotEffectLine
    {
        public readonly string Icon;
        public readonly string Text;
        public readonly bool IsGood;

        public SlotEffectLine(string icon, string text, bool isGood)
        {
            Icon = icon;
            Text = text;
            IsGood = isGood;
        }
    }
}