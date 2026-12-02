namespace Hexwex.Core.Model
{
    /// <summary>One face of a die: a yield paired with the toxicity it leaves on the hex.</summary>
    public readonly struct Face
    {
        public readonly ResourceId Resource;
        public readonly int Amount;
        public readonly int Toxicity;

        public Face(ResourceId resource, int amount, int toxicity)
        {
            Resource = resource;
            Amount = amount;
            Toxicity = toxicity;
        }
    }
}