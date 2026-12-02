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
            new ResourceInfo(ResourceId.Food, "food", "Еда", ResourceKind.Basic, "Кормит сумасшедших"),
            new ResourceInfo(ResourceId.Stone, "stone", "Камень", ResourceKind.Basic, "Даёт здания"),
            new ResourceInfo(ResourceId.Wood, "wood", "Дерево", ResourceKind.Basic, "Даёт здания"),
            new ResourceInfo(ResourceId.Population, "population", "Население", ResourceKind.Special,
                "Работают в зданиях и служат в армии"),
            new ResourceInfo(ResourceId.Hammers, "hammers", "Молотки", ResourceKind.Special, "Даёт здания"),
            new ResourceInfo(ResourceId.Science, "science", "Наука", ResourceKind.Special, "Даёт технологии"),
            new ResourceInfo(ResourceId.Scouting, "scouting", "Разведка", ResourceKind.Special, "Даёт разведку"),
            new ResourceInfo(ResourceId.Mana, "mana", "Мана", ResourceKind.Special, "Даёт активные скиллы"),
            new ResourceInfo(ResourceId.Power, "power", "Власть", ResourceKind.Special, "Меняет выпавшую грань здания"),
            new ResourceInfo(ResourceId.Mad, "mad", "Сумасшедшие", ResourceKind.Negative, "Не работают, съедают еду")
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