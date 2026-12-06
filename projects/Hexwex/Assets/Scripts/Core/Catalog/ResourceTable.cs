using System.Collections.Generic;
using Hexwex.Core.Model;

namespace Hexwex.Core.Catalog
{
    /// <summary>
    ///     The resource table of the spec (<c>core/resources.ts</c>): three basic
    ///     resources, six special ones and one negative one.
    /// </summary>
    public static class ResourceTable
    {
        public static readonly IReadOnlyList<ResourceInfo> All = new[]
        {
            new ResourceInfo(ResourceId.Food, "food", ResourceKind.Basic),
            new ResourceInfo(ResourceId.Stone, "stone", ResourceKind.Basic),
            new ResourceInfo(ResourceId.Wood, "wood", ResourceKind.Basic),
            new ResourceInfo(ResourceId.Population, "population", ResourceKind.Special),
            new ResourceInfo(ResourceId.Hammers, "hammers", ResourceKind.Special),
            new ResourceInfo(ResourceId.Science, "science", ResourceKind.Special),
            new ResourceInfo(ResourceId.Scouting, "scouting", ResourceKind.Special),
            new ResourceInfo(ResourceId.Mana, "mana", ResourceKind.Special),
            new ResourceInfo(ResourceId.Power, "power", ResourceKind.Special),
            new ResourceInfo(ResourceId.Mad, "mad", ResourceKind.Negative)
        };

        public static ResourceInfo Get(ResourceId id)
        {
            return All[(int)id];
        }

        /// <summary>
        ///     What a player starts the first build phase with. Enough stone, wood and
        ///     hammers for a handful of buildings, so the first turn is a real decision.
        /// </summary>
        public static ResourcePool CreateStartingPool()
        {
            var pool = new ResourcePool();
            pool[ResourceId.Food] = 10;
            pool[ResourceId.Stone] = 12;
            pool[ResourceId.Wood] = 12;
            pool[ResourceId.Population] = 6;
            pool[ResourceId.Hammers] = 6;
            // Enough to scout once before an observatory is standing.
            pool[ResourceId.Scouting] = 2;
            // Enough for one face change in the first tax phase, or two cheap ones.
            pool[ResourceId.Power] = 2;
            // Enough for two casts of «Разрушить землю» in the first battles.
            pool[ResourceId.Mana] = 4;

            return pool;
        }
    }
}