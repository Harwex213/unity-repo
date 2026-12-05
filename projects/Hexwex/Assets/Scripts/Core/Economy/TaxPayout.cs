using Hexwex.Core.Model;

namespace Hexwex.Core.Economy
{
    /// <summary>One line of the collection: what one hex pays and what it leaves behind.</summary>
    public readonly struct TaxPayout
    {
        public readonly string HexId;
        public readonly ResourceId Resource;
        public readonly int Amount;

        /// <summary>Percent added to the hex's own toxicity.</summary>
        public readonly int Toxicity;

        public TaxPayout(string hexId, ResourceId resource, int amount, int toxicity)
        {
            HexId = hexId;
            Resource = resource;
            Amount = amount;
            Toxicity = toxicity;
        }
    }
}