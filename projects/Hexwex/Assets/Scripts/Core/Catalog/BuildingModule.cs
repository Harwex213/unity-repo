using System.Collections.Generic;
using Hexwex.Core.Localization;
using Hexwex.Core.Model;

namespace Hexwex.Core.Catalog
{
    /// <summary>
    ///     A module: an annex that takes a slot of a building and improves it. Its texts are
    ///     in the <c>module</c> table under <c>module.&lt;key&gt;.*</c>. What the module does to
    ///     a hex is in <see cref="Hexwex.Core.Island.ModuleRules" />.
    /// </summary>
    public sealed class BuildingModule
    {
        public readonly ModuleId Id;

        /// <summary>What the building pays every tax phase on top of its die, without a roll.</summary>
        public readonly List<AlwaysYield> Income = new();

        /// <summary>The buildings that cannot hold the module.</summary>
        public readonly HashSet<BuildingId> NotIn = new();

        /// <summary>The buildings the island needs before the module can be installed.</summary>
        public readonly List<BuildingId> Requires = new();

        /// <summary>Shoots at the enemies in range, or <c>null</c>.</summary>
        public ModuleAttack Attack;

        /// <summary>Toxicity points the module leaves on its hex every tax phase, as on a die's face.</summary>
        public int Contamination;

        public BuildCost Cost;

        /// <summary>Goes off once a battle, under the first ground enemy in range, or <c>null</c>.</summary>
        public ModuleAttack Mine;

        /// <summary>Added to the building's roll for every neighbour that has the same module.</summary>
        public int Synergy;

        /// <summary>The mad build it themselves: the player cannot install it, and pays power to break it up.</summary>
        public bool Wild;

        public BuildingModule(ModuleId id)
        {
            Id = id;
        }

        public string Key => Loc.KeyOf(Id);

        public string Label => Loc.T("module." + Key + ".name");

        public string Description => Loc.T("module." + Key + ".description");

        /// <summary>The file name of the icon in <c>Resources/Icons</c>.</summary>
        public string ArtName => Key.Replace('_', '-');

        /// <summary>
        ///     The module has nothing to give yet: the config is missing, or all it gives is a
        ///     resource the game does not have. It is shown, but it cannot be installed.
        /// </summary>
        public bool Mock => Income.Count == 0 && Synergy == 0 && Contamination == 0 && Attack == null && Mine == null;
    }
}
