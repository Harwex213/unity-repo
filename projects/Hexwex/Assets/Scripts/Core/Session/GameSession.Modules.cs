using System.Linq;
using Hexwex.Core.Catalog;
using Hexwex.Core.Common;
using Hexwex.Core.Island;
using Hexwex.Core.Localization;
using Hexwex.Core.Model;

namespace Hexwex.Core.Session
{
    public partial class GameSession
    {
        /// <summary>Puts a module into a free slot of the building on the hex. Only in the build phase.</summary>
        public bool InstallModule(string hexId, ModuleId moduleId)
        {
            var player = Human;
            var hex = player.FindHex(hexId);
            if (!IsBuildingAllowed || hex == null) return false;

            var module = Modules.Get(moduleId);
            var refusal = ModuleRules.InstallRefusal(player, hex, module);
            if (refusal != null) return Refuse(refusal);

            Pay(player, module.Cost);
            hex.Modules.Add(moduleId);
            RaiseChanged();

            return true;
        }

        /// <summary>Frees the slot. The price is not returned, and a module of the mad costs power to break up.</summary>
        public bool RemoveModule(string hexId, ModuleId moduleId)
        {
            var player = Human;
            var hex = player.FindHex(hexId);
            if (!IsBuildingAllowed || hex == null) return false;

            var module = Modules.Get(moduleId);
            var refusal = ModuleRules.RemoveRefusal(player, hex, module);
            if (refusal != null) return Refuse(refusal);

            player.Resources[ResourceId.Power] -= ModuleRules.RemoveCost(module);
            hex.Modules.Remove(moduleId);
            RaiseChanged();

            return true;
        }

        /// <summary>
        ///     The build phase opens, and the mad may have built their module overnight. Only on
        ///     the player's island: the rivals use no modules and could not break one up.
        /// </summary>
        private void GrowWildModules()
        {
            var grown = ModuleRules.GrowWild(Human, Rng.FromText(Nickname + ":wild-module:" + Turn));
            if (grown.Count == 0) return;

            var labels = grown.Select(hex => Buildings.Get(hex.Building.Value).Label);
            Notice?.Invoke(Loc.F("module.wild_grown", string.Join(Loc.T("common.list_separator"), labels)));
        }
    }
}
