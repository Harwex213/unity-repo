using System.Collections.Generic;

namespace Hexwex.Core.Session
{
    public sealed class GameOutcome
    {
        public GameOutcomeKind Kind;
        public GameOutcomeReason Reason;
        public int Turn;

        /// <summary>The players who won, the human included when the human won.</summary>
        public List<string> WinnerIds;
    }
}