namespace Hexwex.Core.Session
{
    public sealed class GuideStep
    {
        /// <summary>The picture in <c>Resources/Tutorial</c>.</summary>
        public readonly string Art;

        public readonly GuideStepId Id;
        public readonly string Text;
        public readonly string Title;

        public GuideStep(GuideStepId id, string title, string text, string art)
        {
            Id = id;
            Title = title;
            Text = text;
            Art = art;
        }
    }
}