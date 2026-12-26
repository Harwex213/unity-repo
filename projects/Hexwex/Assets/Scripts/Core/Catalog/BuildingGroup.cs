using System.Collections.Generic;
using Hexwex.Core.Localization;
using Hexwex.Core.Model;

namespace Hexwex.Core.Catalog
{
    /// <summary>
    ///     A folder of the building bar. A group sits under its parent, or at the top
    ///     when it has none, and holds buildings in the order it lists them.
    /// </summary>
    public sealed class BuildingGroup
    {
        public readonly List<BuildingId> Buildings = new();
        public string Id;

        /// <summary>The name the config gave, used when the tables have no text for the group.</summary>
        public string FallbackLabel;

        /// <summary>The id of the group this one sits under, or <c>null</c> at the top.</summary>
        public string Parent;

        public string Label
        {
            get
            {
                var key = "building_group." + Id;

                return Loc.Has(key) || FallbackLabel == null ? Loc.T(key) : FallbackLabel;
            }
        }
    }
}
