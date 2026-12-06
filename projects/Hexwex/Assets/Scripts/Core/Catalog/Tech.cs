using Hexwex.Core.Localization;

namespace Hexwex.Core.Catalog
{
    /// <summary>A technology. Its texts are in the <c>tech</c> table under <c>tech.&lt;id in snake_case&gt;.*</c>.</summary>
    public sealed class Tech
    {
        public readonly TechBranch Branch;
        public readonly int Cost;
        public readonly TechId Id;
        public readonly TechId[] Requires;

        /// <summary>A trophy is not researched: the boss drops it. Science cannot buy it.</summary>
        public readonly bool Trophy;

        /// <summary>Unit ids of <c>core/units.ts</c> this technology fields in the clearing phase.</summary>
        public readonly string[] Unlocks;

        public Tech(TechId id, TechBranch branch, int cost, TechId[] requires, string[] unlocks, bool trophy = false)
        {
            Id = id;
            Branch = branch;
            Cost = cost;
            Requires = requires;
            Unlocks = unlocks;
            Trophy = trophy;
        }

        public string Label => Loc.T("tech." + Loc.KeyOf(Id) + ".name");

        public string Description => Loc.T("tech." + Loc.KeyOf(Id) + ".description");
    }
}
