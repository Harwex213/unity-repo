using System.Collections.Generic;
using Hexwex.Core.Model;

namespace Hexwex.Core.Catalog
{
    /// <summary>
    ///     The tree of the building bar. The config may bring its own tree
    ///     (<c>catalog.groups</c>); without one, this default stands.
    /// </summary>
    public static class BuildingGroups
    {
        /// <summary>Where a building no group lists ends up, so every building can be found.</summary>
        public const string OtherId = "other";

        public static IReadOnlyList<BuildingGroup> Default => new[]
        {
            Group("start", null, BuildingId.SurvivorsOutpost),
            Group("production", null),
            Group("food", "production", BuildingId.Farm),
            Group("raw", "production", BuildingId.Mine, BuildingId.Sawmill),
            Group("settlements", "production", BuildingId.Village, BuildingId.MasonsGuild,
                BuildingId.CyberpsychoGhetto),
            Group("knowledge", "production", BuildingId.University, BuildingId.Observatory),
            Group("energy", "production", BuildingId.ElectricStation, BuildingId.Converter),
            Group("boosters", null, BuildingId.WaterTower, BuildingId.Forge),
            Group("defense", null, BuildingId.ArtilleryTower, BuildingId.Barricades)
        };

        /// <summary>The groups at the top of the tree, in their order.</summary>
        public static List<BuildingGroup> Roots(IReadOnlyList<BuildingGroup> groups)
        {
            return Children(groups, null);
        }

        public static List<BuildingGroup> Children(IReadOnlyList<BuildingGroup> groups, string parentId)
        {
            var children = new List<BuildingGroup>();
            foreach (var group in groups)
                if (group.Parent == parentId)
                    children.Add(group);

            return children;
        }

        /// <summary>The buildings of a group and of every group under it, in the order of the tree.</summary>
        public static List<BuildingId> BuildingsUnder(IReadOnlyList<BuildingGroup> groups, BuildingGroup group)
        {
            var result = new List<BuildingId>(group.Buildings);
            foreach (var child in Children(groups, group.Id)) result.AddRange(BuildingsUnder(groups, child));

            return result;
        }

        /// <summary>
        ///     Cleans a tree for the buildings at hand: a group whose parent is missing, or
        ///     that would sit under itself, moves to the top; a building listed twice stays
        ///     in its first group; a building no group lists goes to <see cref="OtherId" />.
        ///     The groups come back with parents before their children.
        /// </summary>
        public static IReadOnlyList<BuildingGroup> Place(IReadOnlyList<BuildingGroup> source,
            IReadOnlyList<Building> buildings)
        {
            var byId = new Dictionary<string, BuildingGroup>();
            var groups = new List<BuildingGroup>();
            foreach (var group in source)
            {
                if (string.IsNullOrEmpty(group.Id) || byId.ContainsKey(group.Id)) continue;

                var copy = new BuildingGroup { Id = group.Id, Parent = group.Parent, FallbackLabel = group.FallbackLabel };
                byId[copy.Id] = copy;
                groups.Add(copy);
            }

            foreach (var group in groups)
                if (group.Parent != null && (!byId.ContainsKey(group.Parent) || HasCycle(byId, group)))
                    group.Parent = null;

            var known = new HashSet<BuildingId>();
            foreach (var building in buildings) known.Add(building.Id);

            var placed = new HashSet<BuildingId>();
            foreach (var group in source)
            {
                if (string.IsNullOrEmpty(group.Id) || !byId.TryGetValue(group.Id, out var copy)) continue;

                foreach (var id in group.Buildings)
                    if (known.Contains(id) && placed.Add(id))
                        copy.Buildings.Add(id);
            }

            var other = new List<BuildingId>();
            foreach (var building in buildings)
                if (!placed.Contains(building.Id))
                    other.Add(building.Id);

            if (other.Count > 0)
            {
                if (!byId.TryGetValue(OtherId, out var otherGroup))
                {
                    otherGroup = new BuildingGroup { Id = OtherId };
                    byId[OtherId] = otherGroup;
                    groups.Add(otherGroup);
                }

                otherGroup.Buildings.AddRange(other);
            }

            // Parents first, so a walk from the top meets every group once.
            var ordered = new List<BuildingGroup>();
            void Add(string parentId)
            {
                foreach (var group in groups)
                    if (group.Parent == parentId)
                    {
                        ordered.Add(group);
                        Add(group.Id);
                    }
            }

            Add(null);

            return ordered;
        }

        private static bool HasCycle(Dictionary<string, BuildingGroup> byId, BuildingGroup group)
        {
            var seen = new HashSet<string> { group.Id };
            for (var parent = group.Parent; parent != null; parent = byId.TryGetValue(parent, out var next) ? next.Parent : null)
                if (!seen.Add(parent))
                    return true;

            return false;
        }

        private static BuildingGroup Group(string id, string parent, params BuildingId[] buildings)
        {
            var group = new BuildingGroup { Id = id, Parent = parent };
            group.Buildings.AddRange(buildings);

            return group;
        }
    }
}
