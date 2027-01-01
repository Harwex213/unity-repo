using System.Collections.Generic;
using System.Linq;
using Hexwex.Core.Catalog;
using Hexwex.Core.Economy;
using Hexwex.Core.Island;
using Hexwex.Core.Localization;
using Hexwex.Core.Model;
using Hexwex.Core.Session;
using Hexwex.View.Island;
using UnityEngine.UIElements;

namespace Hexwex.View.Ui
{
    public partial class Hud
    {
        /// <summary>The plates follow their hexes as the camera moves.</summary>
        private void PlacePlates()
        {
            if (_plateByHex.Count == 0) return;

            var worldCamera = _game.WorldCamera;
            foreach (var entry in _plateByHex)
            {
                if (!_game.IslandView.TryGetPlateAnchor(entry.Key, out var world) ||
                    worldCamera.WorldToViewportPoint(world).z <= 0f)
                {
                    entry.Value.style.display = DisplayStyle.None;

                    continue;
                }

                var position = RuntimePanelUtils.CameraTransformWorldToPanel(_root.panel, world, worldCamera);
                entry.Value.style.display = DisplayStyle.Flex;
                entry.Value.style.left = position.x;
                entry.Value.style.top = position.y;
                ApplyPlatePop(entry.Key, entry.Value);
            }
        }

        private void RefreshPlayers()
        {
            _players.Clear();
            _players.style.display = _game.ShowBattle ? DisplayStyle.None : DisplayStyle.Flex;

            // A click on a row opens that player's island, read-only. The player's own row comes back home.
            var canVisit = _game.CanSwitchPage;
            var isSetup = Session.Stage != GameStage.Play;
            foreach (var player in Session.Players)
            {
                var current = player;
                var color = Props.Hex(player.Color);
                var row = new Button(() => _game.ViewIsland(current.Id));
                row.AddToClassList("player");
                row.EnableInClassList("eliminated", player.Eliminated);
                row.EnableInClassList("viewed", canVisit && !_game.ShowWorld && player == _game.ViewedPlayer);
                row.SetEnabled(canVisit);
                _players.Add(row);
                var banner = El("player-banner", row);
                banner.style.backgroundColor = color;
                var body = El("player-body", row);
                var name = Text(player.Nickname, "player-name", body);
                name.style.color = color;

                // The army, the buildings and the technologies, each by its icon, as the prototype's row has them.
                var stats = El("player-stats", body);
                PlayerStat(stats, player.Army, "army");
                PlayerStat(stats, GameOver.BuildingCount(player), "building");
                PlayerStat(stats, player.Techs, "science");

                // Before the game starts a check mark shows whose stronghold stands.
                if (isSetup)
                {
                    var check = El(player.StrongholdHexId != null ? "player-check done" : "player-check", row);
                    if (player.StrongholdHexId != null) Icon("check", "player-check-icon", check);
                }
            }
        }

        private void PlayerStat(VisualElement parent, int amount, string icon)
        {
            var stat = El("player-stat", parent);
            Text(amount.ToString(), "player-stat-value", stat);
            Icon(icon, "player-stat-icon", stat);
        }

        /// <summary>What the hex under the pointer, or the selected hex, is and what it rolls.</summary>
        public void RefreshHexPanel()
        {
            if (_hexPanel == null || Session == null) return;

            _hexPanel.Clear();
            _hexPanel.RemoveFromClassList("picking");
            if (_game.ShowBattle)
            {
                RefreshBattlePanel();

                return;
            }

            if (_game.ShowWorld)
            {
                RefreshCellPanel();

                return;
            }

            var player = _game.ViewedPlayer;
            var hex = player.FindHex(_game.SelectedHexId ?? _game.HoveredHexId);
            if (hex == null)
            {
                _hexPanel.style.display = DisplayStyle.None;

                return;
            }

            _hexPanel.style.display = DisplayStyle.Flex;
            var hasStructure = StructureHp.TryGet(player, hex, out var kind, out var hp, out var max);
            if (hasStructure)
            {
                var building = kind == StructureKind.Stronghold ? null : Buildings.Get(hex.Building.Value);
                AddStructureHead(player, hex, building != null ? building.Label : Stronghold.Label,
                    building != null ? building.ArtName : Stronghold.ArtName, hp, max);
            }
            else
            {
                var biome = Biomes.Get(hex.Biome);
                Text(biome.Label, "panel-title", _hexPanel);
                Text(biome.Description, "panel-text", _hexPanel);
            }

            var toxicity = Loc.F("island.hex.toxicity", hex.Toxicity);
            if (Tax.IsDead(hex))
                toxicity += Loc.T("island.hex.dead_suffix");
            else if (Tax.IsFoodBlocked(hex)) toxicity += Loc.T("island.hex.no_food_suffix");

            // The head of a building has its bar; the line is there for what the poison does.
            if (!hasStructure || Tax.IsFoodBlocked(hex))
                Text(toxicity, hex.Toxicity > 0 ? "panel-text toxic" : "panel-text", _hexPanel);

            if (hasStructure && kind != StructureKind.Stronghold && Session.Stage == GameStage.Play &&
                AddModulesSection(player, hex)) return;

            var die = HexDie.On(player, hex);
            // A rival's island is for looking only: its dice are not the player's to turn.
            var roll = _game.IsReadonly ? null : Session.HumanTaxPlan?.FindRoll(hex.Id);

            if (hasStructure && die == null)
                Text(kind == StructureKind.Stronghold ? Loc.T("island.hex.ruins") : Loc.T("island.hex.no_die"),
                    kind == StructureKind.Stronghold ? "panel-text toxic" : "panel-text", _hexPanel);

            if (roll != null && Session.IsTaxOpen)
            {
                Text(Loc.T("island.hex.change_face"), "panel-text", _hexPanel);
                AddFaces(player, hex, roll.Faces, roll);
            }
            else if (die != null)
            {
                Text(Loc.F("island.hex.die", Buildings.AverageAmount(die.Faces).ToString("0.#")), "panel-text",
                    _hexPanel);
                AddFaces(player, hex, die.Faces, null);
            }
            else if (!hex.Building.HasValue && !_game.IsReadonly)
            {
                AddSuggestions(hex);
            }

            if (die != null)
                foreach (var item in die.AlwaysYields)
                {
                    var always = El("row always", _hexPanel);
                    Icon(ResourceTable.Get(item.Resource).Icon, "face-icon", always);
                    Text(Loc.F("island.hex.always", item.Amount, ResourceTable.Get(item.Resource).Label),
                        "panel-text", always);
                }

            if (Session.Stage != GameStage.Play) return;

            if (hex.Id == player.StrongholdHexId)
                AddArmySection(player);
            else if (hex.Building.HasValue) AddWorkersSection(player, hex);
        }

        /// <summary>
        ///     The workers of a production building. A building works only with all its
        ///     workers in place; the button moves one idle person in, or sends one back.
        /// </summary>
        private void AddWorkersSection(Player player, HexTile hex)
        {
            var needed = Population.WorkersNeeded(hex);
            var workers = Population.WorkersOn(hex);
            var idle = Population.Of(player).Idle;
            var isStaffed = workers >= needed;
            var isBuildPhase = Session.IsBuildingAllowed;

            var section = El(isStaffed ? "staff-section" : "staff-section short", _hexPanel);
            Text(Loc.T("island.staff.title"), "staff-title", section);
            var row = El("row staff-row", section);
            Icon("population", "face-icon", row);
            Text(Loc.F(isStaffed ? "island.staff.working" : "island.staff.idle", workers, needed), "staff-status", row);

            if (!_game.IsReadonly)
            {
                var button = Btn(isStaffed ? Loc.T("island.staff.remove") : Loc.T("island.staff.assign"), "small-button staff-button",
                    () => Session.SetHexWorkers(hex.Id, isStaffed ? workers - 1 : workers + 1), row);
                button.SetEnabled(isBuildPhase && (isStaffed || idle > 0));
                var hint = isStaffed
                    ? Loc.T("island.staff.remove_hint")
                    : Loc.F("island.staff.idle_count", idle);
                if (!isBuildPhase)
                    hint = PhaseRefusal;
                else if (!isStaffed && idle <= 0) hint = Loc.T("population.no_idle");

                Text(hint, "staff-note", section);
            }

            if (!isStaffed)
                Text(Loc.T("island.staff.unstaffed"), "panel-text toxic",
                    section);
        }

        /// <summary>
        ///     The army lives in the stronghold. The buttons move one idle person into the
        ///     army, or one soldier back to idle. The whole army goes to the clear phase.
        /// </summary>
        private void AddArmySection(Player player)
        {
            if (_game.IsReadonly) return;

            var army = player.Army;
            var idle = Population.Of(player).Idle;
            var isBuildPhase = Session.IsBuildingAllowed;

            var section = El("staff-section army", _hexPanel);
            Text(Loc.T("island.army.title"), "staff-title", section);
            var row = El("row staff-row", section);
            Icon("militia", "face-icon", row);
            Text(army.ToString(), "staff-status strong", row);
            Text(Loc.F("island.army.idle", idle), "staff-dim", row);

            var buttons = El("row staff-buttons", section);
            Btn(Loc.T("island.army.dismiss"), "small-button staff-button", () => Session.ChangeArmy(-1), buttons)
                .SetEnabled(isBuildPhase && army > 0);
            Btn(Loc.T("island.army.recruit"), "small-button staff-button", () => Session.ChangeArmy(1), buttons)
                .SetEnabled(isBuildPhase && idle > 0);

            var note = !isBuildPhase ? PhaseRefusal :
                idle <= 0 ? Loc.T("island.army.no_idle") : Loc.T("island.army.note");
            Text(note, "staff-note", section);
        }

        private void AddFaces(Player player, HexTile hex, Face[] faces, TaxRoll roll)
        {
            var synergy = ModuleRules.SynergyOn(player, hex);
            for (var index = 0; index < faces.Length; index += 1)
            {
                var faceIndex = index;
                var face = faces[index];
                Tax.FacePayout(face, hex, Session.Effects, out var amount, out var toxicity, synergy);

                var classes = roll != null ? "face" : "face static";
                var note = "";
                if (roll != null)
                {
                    var cost = TaxPlan.PickCost(roll, index);
                    note = index == roll.RolledIndex ? Loc.T("island.face.rolled") : Loc.F("island.face.cost", cost);
                    classes += index == roll.ChosenIndex ? " chosen" : "";
                    classes += Session.HumanTaxPlan.PickRefusal(player, hex.Id, index) != null ? " refused" : "";
                }

                var row = new Button(() =>
                {
                    if (roll != null) Session.PickTaxFace(hex.Id, faceIndex);
                });
                foreach (var name in classes.Split(' ')) row.AddToClassList(name);

                _hexPanel.Add(row);
                Icon(ResourceTable.Get(face.Resource).Icon, "face-icon", row);
                Text("+" + amount, "face-amount", row);
                if (toxicity > 0)
                {
                    Icon("toxicity", "face-icon", row);
                    Text("+" + toxicity + "%", "face-toxicity", row);
                }

                Text(note, "face-note", row);
            }
        }

        /// <summary>The buildings an empty hex can host, the richest die first.</summary>
        private void AddSuggestions(HexTile hex)
        {
            var allowed = Buildings.ForBiome(hex.Biome)
                .OrderByDescending(building => Buildings.AverageYieldOn(building, hex.Biome)).ToList();
            if (allowed.Count == 0)
            {
                Text(Loc.T("island.build.nothing"), "panel-text", _hexPanel);

                return;
            }

            Text(Loc.T("island.build.options"), "panel-text", _hexPanel);
            foreach (var building in allowed)
            {
                var row = El("row suggestion", _hexPanel);
                Icon(building.ArtName, "face-icon", row);
                Text(building.Label, "face-amount", row);
                if (building.Yields.HasValue && Buildings.FacesOn(building, hex.Biome).Length > 0)
                {
                    Icon(ResourceTable.Get(building.Yields.Value).Icon, "face-icon", row);
                    Text("≈" + Buildings.AverageYieldOn(building, hex.Biome).ToString("0.#"), "face-note", row);
                }
            }
        }

        /// <summary>In the tax phase every rolled die shows what it will pay, above its hex.</summary>
        private void RefreshPlates()
        {
            _plates.Clear();
            _plateByHex.Clear();

            if (Session.IsBuildingAllowed && !_game.ShowWorld && !_game.ShowBattle)
            {
                AddStaffPlates(_game.ViewedPlayer);

                return;
            }

            var plan = Session.HumanTaxPlan;
            if (plan == null || !Session.IsTaxOpen || _game.ShowWorld || _game.IsReadonly || _game.Collecting) return;

            var player = Session.Human;
            foreach (var roll in plan.Rolls)
            {
                var hex = player.FindHex(roll.HexId);
                if (hex == null) continue;

                var face = roll.Faces[roll.ChosenIndex];
                Tax.FacePayout(face, hex, Session.Effects, out var amount, out var toxicity,
                    ModuleRules.SynergyOn(player, hex));

                var plate = El(roll.ChosenIndex == roll.RolledIndex ? "plate" : "plate changed", _plates);
                plate.pickingMode = PickingMode.Ignore;
                Icon(ResourceTable.Get(face.Resource).Icon, "plate-icon", plate).pickingMode = PickingMode.Ignore;
                Text("+" + amount, "plate-amount", plate).pickingMode = PickingMode.Ignore;
                if (toxicity > 0 && !Buildings.HasConverter(player))
                {
                    Icon("toxicity", "plate-icon", plate).pickingMode = PickingMode.Ignore;
                    Text("+" + toxicity + "%", "plate-toxicity", plate).pickingMode = PickingMode.Ignore;
                }

                _plateByHex.Add(new KeyValuePair<string, VisualElement>(roll.HexId, plate));
            }
        }

        /// <summary>
        ///     In the build phase every building shows its people over its hex: the
        ///     person icon and "1/1", red when it lacks workers. The stronghold shows
        ///     its army: the militia icon and the soldier count.
        /// </summary>
        private void AddStaffPlates(Player player)
        {
            foreach (var hex in player.Hexes)
            {
                var isStronghold = hex.Id == player.StrongholdHexId;
                if (!isStronghold && !hex.Building.HasValue) continue;

                var isShort = !isStronghold && !Population.IsStaffed(hex);
                var plate = El(isShort ? "plate staff short" : "plate staff", _plates);
                plate.pickingMode = PickingMode.Ignore;
                Icon(isStronghold ? "militia" : "population", "plate-icon", plate).pickingMode = PickingMode.Ignore;
                var text = isStronghold
                    ? player.Army.ToString()
                    : Population.WorkersOn(hex) + "/" + Population.WorkersNeeded(hex);
                Text(text, "plate-amount", plate).pickingMode = PickingMode.Ignore;
                _plateByHex.Add(new KeyValuePair<string, VisualElement>(hex.Id, plate));
            }
        }
    }
}