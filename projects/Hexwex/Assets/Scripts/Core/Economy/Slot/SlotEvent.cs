using Hexwex.Core.Localization;

namespace Hexwex.Core.Economy.Slot
{
    /// <summary>
    ///     A slot event. Its texts are in the <c>slot</c> table under
    ///     <c>slot.event.&lt;id with _ for -&gt;.*</c>.
    /// </summary>
    public sealed class SlotEvent
    {
        public readonly SlotEffect[] Effects;

        /// <summary>The icon's file name in the prototype's <c>assets/icons</c>, without the extension.</summary>
        public readonly string Icon;

        public readonly string Id;
        public readonly int Level;
        public readonly SlotOutcome Outcome;

        public SlotEvent(string id, int level, SlotOutcome outcome, string icon, params SlotEffect[] effects)
        {
            Id = id;
            Level = level;
            Outcome = outcome;
            Icon = icon;
            Effects = effects;
        }

        public string Title => Loc.T("slot.event." + Id.Replace('-', '_') + ".title");

        public string Text => Loc.T("slot.event." + Id.Replace('-', '_') + ".text");
    }
}
