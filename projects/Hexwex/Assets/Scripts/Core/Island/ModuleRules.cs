using System.Collections.Generic;
using System.Linq;
using Hexwex.Core.Catalog;
using Hexwex.Core.Common;
using Hexwex.Core.Localization;
using Hexwex.Core.Model;

namespace Hexwex.Core.Island
{
    /// <summary>
    ///     The rules of the modules: what can go into a building and what the installed
    ///     modules do. A module works only while its building does, so a building without
    ///     its workers gets nothing from its modules. The module of the mad is the
    ///     exception: it always poisons the hex.
    ///     As in <see cref="BuildRules" />, a refusal is the reason why not, or <c>null</c>.
    /// </summary>
    public static class ModuleRules
    {
        public static bool HasFreeSlot(HexTile hex)
        {
            return hex.Building.HasValue && hex.Modules.Count < Modules.SlotsPerBuilding;
        }

        public static bool Fits(BuildingModule module, HexTile hex)
        {
            return hex.Building.HasValue && !module.NotIn.Contains(hex.Building.Value);
        }

        public static string InstallRefusal(Player player, HexTile hex, BuildingModule module)
        {
            if (!hex.Building.HasValue) return Loc.T("module.no_building");

            if (module.Wild) return Loc.F("module.wild", module.Label);

            if (module.Mock) return Loc.T("module.mock");

            if (hex.Modules.Contains(module.Id)) return Loc.F("module.already_here", module.Label);

            if (!HasFreeSlot(hex)) return Loc.T("module.no_slot");

            if (!Fits(module, hex))
                return Loc.F("module.does_not_fit", module.Label, Buildings.Get(hex.Building.Value).Label);

            var missing = module.Requires.Where(id => !player.Hexes.Exists(other => other.Building == id))
                .Select(id => Buildings.Get(id).Label).ToList();
            if (missing.Count > 0)
                return Loc.F("module.requires", string.Join(Loc.T("common.list_separator"), missing));

            var pool = player.Resources;
            if (pool[ResourceId.Stone] < module.Cost.Stone || pool[ResourceId.Wood] < module.Cost.Wood ||
                pool[ResourceId.Hammers] < module.Cost.Hammers)
                return Loc.F("module.no_resources", module.Label);

            return null;
        }

        /// <summary>The power it takes to remove the module. Only the module of the mad resists.</summary>
        public static int RemoveCost(BuildingModule module)
        {
            return module.Wild ? Modules.DisperseCost : 0;
        }

        public static string RemoveRefusal(Player player, HexTile hex, BuildingModule module)
        {
            if (!hex.Modules.Contains(module.Id)) return Loc.F("module.not_here", module.Label);

            var cost = RemoveCost(module);
            var power = player.Resources[ResourceId.Power];

            return power < cost ? Loc.F("tax.no_power", cost, power) : null;
        }

        /// <summary>The modules that work now.</summary>
        public static IEnumerable<BuildingModule> Working(HexTile hex)
        {
            if (!hex.Building.HasValue) return Enumerable.Empty<BuildingModule>();

            var isStaffed = Population.IsStaffed(hex);

            return hex.Modules.Select(Modules.Get).Where(module => isStaffed || module.Wild);
        }

        /// <summary>
        ///     What the resonators add to the roll of the building on the hex: for every
        ///     neighbouring building with the same working module, that module's synergy.
        /// </summary>
        public static int SynergyOn(Player player, HexTile hex)
        {
            var bonus = 0;
            foreach (var module in Working(hex))
            {
                if (module.Synergy == 0) continue;

                foreach (var cell in HexMath.Neighbors(hex.Q, hex.R))
                {
                    var neighbor = player.FindHex(HexMath.HexId(cell.Q, cell.R));
                    if (neighbor != null && Working(neighbor).Contains(module)) bonus += module.Synergy;
                }
            }

            return bonus;
        }

        public static ModuleAttack AttackOn(HexTile hex)
        {
            return Working(hex).Select(module => module.Attack).FirstOrDefault(attack => attack != null);
        }

        public static ModuleAttack MineOn(HexTile hex)
        {
            return Working(hex).Select(module => module.Mine).FirstOrDefault(mine => mine != null);
        }

        /// <summary>
        ///     The chance that the mad build their module in one building this turn: the mad in
        ///     the building, over everyone on the island, times the coefficient of the config.
        ///     The game does not house the mad yet, so they count as spread evenly over the buildings.
        /// </summary>
        public static double WildChance(Player player)
        {
            var mad = player.Resources[ResourceId.Mad];
            var buildings = player.Hexes.Count(hex => hex.Building.HasValue);
            if (mad <= 0 || buildings == 0) return 0;

            return (double)mad / buildings / (player.Resources[ResourceId.Population] + mad) * Modules.WildChance;
        }

        /// <summary>The mad build their modules in the free slots. Returns the hexes that got one.</summary>
        public static List<HexTile> GrowWild(Player player, Rng rng)
        {
            var grown = new List<HexTile>();
            var chance = WildChance(player);
            if (chance <= 0) return grown;

            foreach (var module in Modules.All)
            {
                if (!module.Wild) continue;

                foreach (var hex in player.Hexes)
                {
                    if (!Fits(module, hex) || !HasFreeSlot(hex) || hex.Modules.Contains(module.Id)) continue;

                    if (rng.Next() >= chance) continue;

                    hex.Modules.Add(module.Id);
                    grown.Add(hex);
                }
            }

            return grown;
        }
    }
}
