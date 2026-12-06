using Hexwex.Core.Localization;

namespace Hexwex.Core.Session
{
    /// <summary>A guide card. Its texts are in the <c>guide</c> table under <c>guide.&lt;art&gt;.*</c>.</summary>
    public sealed class GuideStep
    {
        /// <summary>The picture in <c>Resources/Tutorial</c>. It also keys the texts.</summary>
        public readonly string Art;

        public readonly GuideStepId Id;

        public GuideStep(GuideStepId id, string art)
        {
            Id = id;
            Art = art;
        }

        public string Title => Loc.T("guide." + Art + ".title");

        public string Text => Loc.T("guide." + Art + ".text");
    }
}
