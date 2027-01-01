using System.Globalization;
using Hexwex.Core.Catalog;
using Hexwex.Core.Economy;
using Hexwex.Core.Island;
using Hexwex.Core.Localization;
using Hexwex.Core.Model;
using Hexwex.View.Island;
using UnityEngine;
using UnityEngine.UIElements;

namespace Hexwex.View.Ui
{
    /// <summary>
    ///     The card of a building on the hex panel, as the design map draws it: the head with
    ///     the bars and the demolish button, and under it the slots of the modules. An empty
    ///     slot opens the list of the modules, a filled one shows what stands in it.
    /// </summary>
    public sealed partial class Hud
    {
        /// <summary>The hex whose demolish button was clicked once and waits for the second click.</summary>
        private string _demolishHexId;

        /// <summary>The hex the open list or the open module belongs to. Another hex closes both.</summary>
        private string _moduleHexId;

        /// <summary>The module whose details are open, or <c>null</c>.</summary>
        private ModuleId? _openModule;

        private bool _pickingModule;

        /// <summary>What the panel holds above and below the list of the modules.</summary>
        private const float ModuleListTop = 270f;

        private const float ModuleListMinHeight = 200f;

        private bool CanEditModules => !_game.IsReadonly && Session.IsBuildingAllowed;

        /// <summary>The emblem, the name, the hit points and the toxicity of what stands on the hex.</summary>
        private void AddStructureHead(Player player, HexTile hex, string label, string artName, int hp, int max)
        {
            if (_demolishHexId != hex.Id) _demolishHexId = null;

            var biome = Biomes.Get(hex.Biome);
            var head = El("structure-head", _hexPanel);

            var emblem = new HexEmblem(Props.Hex(biome.Color), Props.Hex(biome.EdgeColor));
            emblem.AddToClassList("structure-emblem");
            head.Add(emblem);
            Icon(artName, "structure-icon", emblem);

            var body = El("structure-body", head);
            Text(label, "panel-title", body);
            Text(biome.Label, "structure-biome", body);
            Bar(body, null, "hp", hp, max);
            Bar(body, "toxicity", "toxicity", hex.Toxicity, Tax.DeadToxicityPct);

            if (hex.Id == player.StrongholdHexId || !CanEditModules) return;

            var isArmed = _demolishHexId == hex.Id;
            var demolish = new Button(() =>
            {
                if (_demolishHexId == hex.Id)
                {
                    _demolishHexId = null;
                    Session.Demolish(hex.Id);

                    return;
                }

                _demolishHexId = hex.Id;
                _game.SelectHex(hex.Id);
            });
            demolish.AddToClassList("structure-demolish");
            demolish.EnableInClassList("armed", isArmed);
            head.Add(demolish);
            Icon("demolish", "structure-demolish-icon", demolish);
            Hint(demolish, Loc.T("building.card.demolish"),
                new[] { isArmed ? Loc.T("building.card.demolish_armed") : Loc.T("building.card.demolish_hint") });
        }

        private void Bar(VisualElement parent, string icon, string kind, int value, int max)
        {
            var row = El("bar-row", parent);
            if (icon != null) Icon(icon, "bar-icon", row);

            var track = El("bar-track", row);
            var fill = El("bar-fill " + kind, track);
            fill.style.width = Length.Percent(max > 0 ? 100f * value / max : 0f);
            Text(value + "/" + max, "bar-value", row);
        }

        /// <summary>
        ///     The slots, and under them the open list or the open module. Returns whether one
        ///     of the two is open: the rest of the panel then makes room for it.
        /// </summary>
        private bool AddModulesSection(Player player, HexTile hex)
        {
            if (_moduleHexId != hex.Id || !CanEditModules) _pickingModule = false;

            if (_moduleHexId != hex.Id || (_openModule.HasValue && !hex.Modules.Contains(_openModule.Value)))
                _openModule = null;

            _hexPanel.EnableInClassList("picking", _pickingModule);
            var section = El("staff-section modules", _hexPanel);
            Text(_pickingModule ? Loc.T("module.pick") : Loc.T("module.title"), "staff-title", section);

            var slots = El("module-slots", section);
            foreach (var id in hex.Modules) AddFilledSlot(slots, hex, Modules.Get(id));

            for (var index = hex.Modules.Count; index < Modules.SlotsPerBuilding; index += 1) AddEmptySlot(slots, hex);

            if (_openModule.HasValue)
                AddModuleDetails(section, player, hex, Modules.Get(_openModule.Value));
            else if (_pickingModule)
                AddModuleList(section, player, hex);
            else if (hex.Modules.Count > 0 && !Population.IsStaffed(hex))
                Text(Loc.T("module.unstaffed"), "staff-note", section);

            return _pickingModule || _openModule.HasValue;
        }

        private void AddFilledSlot(VisualElement slots, HexTile hex, BuildingModule module)
        {
            var slot = Slot(slots, hex, () =>
            {
                _pickingModule = false;
                _openModule = _openModule == module.Id ? null : module.Id;
            });
            slot.AddToClassList("filled");
            slot.EnableInClassList("wild", module.Wild);
            slot.EnableInClassList("open", _openModule == module.Id);
            Icon(module.ArtName, "module-slot-icon", slot);
            Hint(slot, module.Label, new[] { module.Description });
        }

        private void AddEmptySlot(VisualElement slots, HexTile hex)
        {
            var slot = Slot(slots, hex, () =>
            {
                _openModule = null;
                _pickingModule = !_pickingModule;
            });
            slot.AddToClassList("empty");
            slot.EnableInClassList("open", _pickingModule);
            slot.EnableInClassList("closed", !CanEditModules);
            Text("+", "module-plus", slot);
            Hint(slot, Loc.T("module.empty_slot"), new[] { CanEditModules ? Loc.T("module.empty_slot_hint") : PhaseRefusal });
        }

        /// <summary>A click works on the hex of the panel, so that hex gets selected and the panel stays with it.</summary>
        private Button Slot(VisualElement slots, HexTile hex, System.Action onClick)
        {
            var slot = new Button(() =>
            {
                if (_moduleHexId != hex.Id)
                {
                    _moduleHexId = hex.Id;
                    _openModule = null;
                    _pickingModule = false;
                }

                onClick();
                _game.SelectHex(hex.Id);
            });
            slot.AddToClassList("module-slot");
            slots.Add(slot);

            return slot;
        }

        /// <summary>The modules the player can install. One that is refused stays in the list and says why.</summary>
        private void AddModuleList(VisualElement section, Player player, HexTile hex)
        {
            // On a wide, low screen the whole list does not fit under the head and the slots.
            var list = new ScrollView(ScrollViewMode.Vertical)
            {
                horizontalScrollerVisibility = ScrollerVisibility.Hidden,
                style = { maxHeight = Mathf.Max(ModuleListMinHeight, _root.layout.height - ModuleListTop) }
            };
            section.Add(list);

            foreach (var module in Modules.All)
            {
                if (module.Wild || hex.Modules.Contains(module.Id)) continue;

                var refusal = ModuleRules.InstallRefusal(player, hex, module);
                var row = new Button(() =>
                {
                    // A refused click says why through the session's notice, and the list stays open.
                    if (refusal == null) _pickingModule = false;

                    Session.InstallModule(hex.Id, module.Id);
                });
                row.AddToClassList("module-row");
                row.EnableInClassList("refused", refusal != null);
                list.Add(row);

                Icon(module.ArtName, "module-row-icon", row);
                var body = El("module-row-body", row);
                var head = El("row", body);
                Text(module.Label, "module-name", head);
                if (!module.Mock) AddModuleCost(head, module, player);

                AddModuleEffects(body, module);
                if (refusal != null) Text(refusal, "module-refusal", body);
                Hint(row, module.Label, new[] { module.Description });
            }
        }

        private void AddModuleCost(VisualElement parent, BuildingModule module, Player player)
        {
            var cost = El("module-cost", parent);
            if (module.Cost.Stone > 0) HintCost(cost, "stone", module.Cost.Stone, player.Resources[ResourceId.Stone]);
            if (module.Cost.Wood > 0) HintCost(cost, "wood", module.Cost.Wood, player.Resources[ResourceId.Wood]);
            if (module.Cost.Hammers > 0) HintCost(cost, "hammers", module.Cost.Hammers, player.Resources[ResourceId.Hammers]);
        }

        private void AddModuleEffects(VisualElement owner, BuildingModule module)
        {
            var parent = El("module-effects", owner);
            foreach (var item in module.Income)
                AddEffect(parent, ResourceTable.Get(item.Resource).Icon, Loc.F("module.effect.income", item.Amount));

            if (module.Contamination > 0)
                AddEffect(parent, "toxicity",
                    Loc.F("module.effect.contamination", module.Contamination * Tax.ToxicityPerFacePointPct),
                    "face-toxicity");

            if (module.Synergy > 0) AddEffect(parent, null, Loc.F("module.effect.synergy", module.Synergy));

            if (module.Attack != null)
                AddEffect(parent, null, Loc.F("module.effect.attack", Number(module.Attack.Damage),
                    Number(module.Attack.Cooldown), Number(module.Attack.Range)));

            if (module.Mine != null)
                AddEffect(parent, null,
                    Loc.F("module.effect.mine", Number(module.Mine.Damage), Number(module.Mine.Range)));
        }

        private void AddEffect(VisualElement parent, string icon, string text, string kind = "module-effect")
        {
            var row = El("row", parent);
            if (icon != null) Icon(icon, "module-effect-icon", row);

            Text(text, kind, row);
        }

        private void AddModuleDetails(VisualElement section, Player player, HexTile hex, BuildingModule module)
        {
            var details = El("module-details", section);
            Text(module.Label, "module-name", details);
            Text(module.Description, "panel-text", details);
            AddModuleEffects(details, module);
            if (module.Synergy > 0)
                AddEffect(details, null, Loc.F("module.effect.synergy_now", ModuleRules.SynergyOn(player, hex)));

            if (!module.Wild && !Population.IsStaffed(hex)) Text(Loc.T("module.unstaffed"), "staff-note", details);

            var buttons = El("row staff-buttons", details);
            Btn(Loc.T("module.back"), "small-button staff-button", () =>
            {
                _openModule = null;
                RefreshHexPanel();
            }, buttons);
            if (_game.IsReadonly) return;

            var cost = ModuleRules.RemoveCost(module);
            Btn(cost > 0 ? Loc.F("module.disperse", cost) : Loc.T("module.remove"), "small-button staff-button",
                () => Session.RemoveModule(hex.Id, module.Id), buttons).SetEnabled(CanEditModules);
            Text(!CanEditModules ? PhaseRefusal :
                ModuleRules.RemoveRefusal(player, hex, module) ?? Loc.T("module.remove_note"), "staff-note", details);
        }

        private static string Number(double value)
        {
            return value.ToString("0.#", CultureInfo.InvariantCulture);
        }
    }
}
