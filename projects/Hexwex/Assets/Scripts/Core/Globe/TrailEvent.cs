namespace Hexwex.Core.Globe
{
    public sealed class TrailEvent
    {
        public readonly TrailEventId Id;
        public readonly string Text;
        public readonly string Title;

        public TrailEvent(TrailEventId id, string title, string text)
        {
            Id = id;
            Title = title;
            Text = text;
        }
    }
}