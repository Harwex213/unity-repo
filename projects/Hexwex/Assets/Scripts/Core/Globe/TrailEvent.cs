using Hexwex.Core.Localization;

namespace Hexwex.Core.Globe
{
    /// <summary>A trail event. Its texts are in the <c>trail</c> table under <c>trail.&lt;id in snake_case&gt;.*</c>.</summary>
    public sealed class TrailEvent
    {
        public readonly TrailEventId Id;

        public TrailEvent(TrailEventId id)
        {
            Id = id;
        }

        public string Title => Loc.T("trail." + Loc.KeyOf(Id) + ".title");

        public string Text => Loc.T("trail." + Loc.KeyOf(Id) + ".text");
    }
}
