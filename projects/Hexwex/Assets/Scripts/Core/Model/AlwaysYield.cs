namespace Hexwex.Core.Model
{
    /// <summary>
    ///     A yield that comes every tax phase without a roll, on top of the die: the
    ///     stronghold's power. It leaves no toxicity.
    /// </summary>
    public readonly struct AlwaysYield
    {
        public readonly ResourceId Resource;
        public readonly int Amount;

        public AlwaysYield(ResourceId resource, int amount)
        {
            Resource = resource;
            Amount = amount;
        }
    }
}