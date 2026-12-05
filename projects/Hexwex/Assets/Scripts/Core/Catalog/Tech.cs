namespace Hexwex.Core.Catalog
{
    public sealed class Tech
    {
        public readonly TechBranch Branch;
        public readonly int Cost;
        public readonly string Description;
        public readonly TechId Id;
        public readonly string Label;
        public readonly TechId[] Requires;

        /// <summary>A trophy is not researched: the boss drops it. Science cannot buy it.</summary>
        public readonly bool Trophy;

        /// <summary>Unit ids of <c>core/units.ts</c> this technology fields in the clearing phase.</summary>
        public readonly string[] Unlocks;

        public Tech(TechId id, string label, TechBranch branch, int cost, TechId[] requires, string description,
            string[] unlocks, bool trophy = false)
        {
            Id = id;
            Label = label;
            Branch = branch;
            Cost = cost;
            Requires = requires;
            Description = description;
            Unlocks = unlocks;
            Trophy = trophy;
        }
    }
}