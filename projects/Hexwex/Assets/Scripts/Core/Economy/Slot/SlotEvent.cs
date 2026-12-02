namespace Hexwex.Core.Economy.Slot
{
    public sealed class SlotEvent
    {
        public readonly SlotEffect[] Effects;

        /// <summary>The icon's file name in the prototype's <c>assets/icons</c>, without the extension.</summary>
        public readonly string Icon;

        public readonly string Id;
        public readonly int Level;
        public readonly SlotOutcome Outcome;
        public readonly string Text;
        public readonly string Title;

        public SlotEvent(string id, int level, SlotOutcome outcome, string title, string text, string icon,
            params SlotEffect[] effects)
        {
            Id = id;
            Level = level;
            Outcome = outcome;
            Title = title;
            Text = text;
            Icon = icon;
            Effects = effects;
        }
    }
}