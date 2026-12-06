using Hexwex.Core.Catalog;
using Hexwex.Core.Common;
using Hexwex.Core.Globe;
using Hexwex.Core.Localization;
using Hexwex.Core.Model;
using Hexwex.View.Island;
using UnityEngine.UIElements;

namespace Hexwex.View.Ui
{
    public partial class Hud
    {
        /// <summary>
        ///     What the selected cell of the globe is worth: the scouting report, the
        ///     faction that holds it, the toxic trail left in it, and the two things the
        ///     spec lets a player do in the scout phase. Scouting costs more the farther
        ///     the cell is from the island.
        /// </summary>
        private void RefreshCellPanel()
        {
            var world = Session.World;
            var player = Session.Human;
            var cell = world.Get(_game.SelectedCellId ?? _game.HoveredCellId);
            _hexPanel.style.display = DisplayStyle.Flex;

            if (cell == null)
            {
                Text(Loc.T("globe.panel.no_hex"), "panel-title", _hexPanel);
                Text(Loc.T("globe.panel.no_hex_hint"), "panel-text",
                    _hexPanel);

                return;
            }

            var isHere = cell.Id == player.CellId;
            var visibility = WorldRules.Visibility(world, cell);
            var scout = WorldRules.CheckScout(world, player.CellId, cell.Id, player.Resources[ResourceId.Scouting]);
            var moveRefusal = WorldRules.MoveRefusal(world, player.CellId, cell.Id, Session.MovedThisTurn);
            var owner = cell.Revealed && cell.OwnerId != null
                ? Session.Players.Find(candidate => candidate.Id == cell.OwnerId)
                : null;
            var isLair = cell.Revealed && cell.Boss;
            var isHeld = cell.Kind == CellKind.Island && !cell.Cleared && cell.IslandCount > 0;

            var title = isLair ? Loc.T("battle.boss_lair")
                : isHere ? Loc.T("globe.panel.your_hex")
                : owner != null ? Loc.F("globe.panel.island_of", owner.Nickname)
                : visibility == CellVisibility.Frontier ? Loc.T("globe.panel.frontier")
                : visibility == CellVisibility.Fogged ? Loc.T("globe.panel.fogged")
                : cell.Kind == CellKind.Void ? Loc.T("globe.panel.void")
                : cell.Kind == CellKind.Island ? Loc.T("globe.panel.wild_island")
                : Loc.T("globe.panel.settlement");
            Text(title, isLair ? "panel-title bad" : "panel-title", _hexPanel);

            if (!cell.Revealed)
            {
                Text(Loc.T("globe.panel.fogged_hint"), "panel-text", _hexPanel);
                if (!scout.Ok) Text(scout.Refusal, "panel-text bad", _hexPanel);
            }
            else if (cell.Kind == CellKind.Void)
            {
                Text(Loc.T("globe.panel.void_hint"), "panel-text", _hexPanel);
            }
            else if (cell.Kind == CellKind.Settlement)
            {
                var row = El("row", _hexPanel);
                Icon("village", "face-icon", row);
                Text(Loc.T("globe.panel.settlement_soon"), "panel-text", row);
            }
            else if (isLair)
            {
                var row = El("row", _hexPanel);
                Icon("boss", "face-icon", row);
                Text(player.BossSlain ? Loc.T("globe.boss.slain") : Loc.T("globe.boss.waiting"),
                    "panel-text bad", row);
                Text(
                    player.BossSlain
                        ? Loc.T("globe.boss.trophy")
                        : Loc.T("globe.boss.invite"),
                    "panel-text",
                    _hexPanel);
            }
            else
            {
                var isEmpty = cell.Cleared || cell.IslandCount == 0;
                var row = El("row", _hexPanel);
                Icon(cell.Cleared ? "check" : "skeleton", "face-icon", row);
                Text(isEmpty ? Loc.F("globe.cell.cleared", Biomes.Get(cell.Biome).Label) : Loc.F("globe.cell.wild", Biomes.Get(cell.Biome).Label, cell.IslandCount),
                    "panel-text", row);

                if (!isEmpty)
                    Text(
                        cell.Activated
                            ? Loc.T("globe.cell.awake")
                            : Loc.T("globe.cell.asleep"),
                        "panel-text",
                        _hexPanel);
            }

            if (cell.Revealed)
            {
                if (cell.Faction.HasValue)
                {
                    var faction = Factions.Get(cell.Faction.Value);
                    var badge = new Button(() =>
                    {
                        _factionsOpen = true;
                        RefreshOverlay();
                    });
                    badge.AddToClassList("face");
                    badge.tooltip = Loc.F("globe.faction_badge", faction.Name);
                    _hexPanel.Add(badge);
                    Icon(faction.Icon, "card-icon", badge);
                    var body = El("player-body", badge);
                    Text(
                        faction.Id == FactionId.Helios
                            ? faction.Name + " · " + Factions.NexusArcologyName
                            : faction.Name, "face-amount", body);
                    Text(isHeld || cell.Boss ? Loc.T("globe.faction.holds") : Loc.T("globe.faction.driven_out"), "player-meta", body);
                }

                if (owner != null)
                {
                    var row = El("row", _hexPanel);
                    Icon("stronghold", "face-icon", row);
                    Text(Loc.F("globe.player_here", owner.Nickname), "panel-text", row).style.color = Props.Hex(owner.Color);
                }

                var trail = El("row", _hexPanel);
                Icon("toxicity", "face-icon", trail);
                Text(Loc.F("globe.trail", cell.ToxicTrail), "panel-text toxic", trail);
                Text(Loc.F("globe.trail_chance", JsMath.Round(TrailEvents.EventChance(cell.ToxicTrail) * 100)),
                    "panel-text", _hexPanel);
            }

            // Scouting and the flight belong to the scout phase.
            var isLocked = !Session.IsExplorationOpen;
            var buttons = El("row cell-buttons", _hexPanel);

            if (!cell.Revealed)
            {
                var scoutButton = new Button(_game.ScoutSelected);
                scoutButton.AddToClassList("small-button");
                scoutButton.AddToClassList("row");
                scoutButton.SetEnabled(!isLocked && scout.Ok);
                buttons.Add(scoutButton);
                Text(Loc.T("globe.scout"), "cost-value", scoutButton);
                Icon("scouting", "cost-icon", scoutButton);
                Text(scout.Cost.ToString(), "cost-value", scoutButton);
            }

            if (!isHere)
                Btn(Session.MovedThisTurn ? Loc.T("globe.already_moved") : Loc.T("globe.fly_here"), "small-button", _game.FlyToSelected,
                        buttons)
                    .SetEnabled(!isLocked && moveRefusal == null);
        }

        /// <summary>The bottom bar of the global map: what the phase allows, and the way on.</summary>
        private void RefreshWorldBottom()
        {
            Btn(Loc.T("globe.factions"), "small-button", () =>
            {
                _factionsOpen = true;
                RefreshOverlay();
            }, _bottom);

            if (!Session.IsExplorationOpen)
            {
                Text(Loc.T("globe.hint.not_scout_phase"), "hint", _bottom);

                return;
            }

            Text(
                Session.MovedThisTurn
                    ? Loc.T("globe.hint.moved")
                    : Loc.T("globe.hint.scout"),
                "hint",
                _bottom);
        }

        /// <summary>Who holds the islands of the world: the six factions, their strengths and weaknesses.</summary>
        private void AddFactions(VisualElement modal)
        {
            var close = _externalClose;
            Text(Loc.T("globe.factions"), "modal-title", modal);
            var list = new ScrollView();
            list.AddToClassList("tech-list");
            modal.Add(list);

            foreach (var faction in Factions.All)
            {
                var row = El("tech", list);
                var head = El("row", row);
                Icon(faction.Icon, "card-icon", head);
                var names = El("player-body", head);
                Text(faction.Name, "panel-subtitle", names);
                Text(faction.Tagline, "player-meta", names);
                Text(faction.Summary, "panel-text", row);
                Text(Loc.F("faction.strength_line", faction.Strength), "panel-text good", row);
                Text(Loc.F("faction.weakness_line", faction.Weakness), "panel-text bad", row);
            }

            Btn(Loc.T("common.close"), "end-button", () =>
            {
                if (close != null)
                {
                    close();

                    return;
                }

                _factionsOpen = false;
                RefreshOverlay();
            }, modal);
        }
    }
}