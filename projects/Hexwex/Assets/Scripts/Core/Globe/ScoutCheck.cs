namespace Hexwex.Core.Globe
{
    /// <summary>The answer to "may the player scout this cell", with the numbers the panel shows.</summary>
    public readonly struct ScoutCheck
    {
        /// <summary>Why the action is refused, or <c>null</c> when it is allowed.</summary>
        public readonly string Refusal;

        public readonly int Cost;

        /// <summary>Flights from the player's cell, or -1 when unreachable.</summary>
        public readonly int Distance;

        public ScoutCheck(string refusal, int cost, int distance)
        {
            Refusal = refusal;
            Cost = cost;
            Distance = distance;
        }

        public bool Ok => Refusal == null;
    }
}