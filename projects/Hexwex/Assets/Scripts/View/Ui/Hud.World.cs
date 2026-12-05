using Hexwex.Core.Catalog;
using Hexwex.Core.Common;
using Hexwex.Core.Globe;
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
                Text("Гекс не выбран", "panel-title", _hexPanel);
                Text("Кликните по гексу на глобусе: здесь появятся разведка, фракция и перелёт.", "panel-text",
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

            var title = isLair ? "Логово Повелителя Мора"
                : isHere ? "Ваш гекс"
                : owner != null ? "Остров: " + owner.Nickname
                : visibility == CellVisibility.Frontier ? "Неразведанный гекс"
                : visibility == CellVisibility.Fogged ? "Гекс в тумане"
                : cell.Kind == CellKind.Void ? "Облака"
                : cell.Kind == CellKind.Island ? "Дикий остров"
                : "Поселение";
            Text(title, isLair ? "panel-title bad" : "panel-title", _hexPanel);

            if (!cell.Revealed)
            {
                Text("Под туманом облака, остров или поселение. Разведка покажет, что здесь.", "panel-text", _hexPanel);
                if (!scout.Ok) Text(scout.Refusal, "panel-text bad", _hexPanel);
            }
            else if (cell.Kind == CellKind.Void)
            {
                Text("Облака над морем. Здесь пусто, но пролететь можно.", "panel-text", _hexPanel);
            }
            else if (cell.Kind == CellKind.Settlement)
            {
                var row = El("row", _hexPanel);
                Icon("village", "face-icon", row);
                Text("Поселение — скоро", "panel-text", row);
            }
            else if (isLair)
            {
                var row = El("row", _hexPanel);
                Icon("boss", "face-icon", row);
                Text(player.BossSlain ? "Повелитель Мора повержен вами" : "Здесь ждёт босс — Повелитель Мора",
                    "panel-text bad", row);
                Text(
                    player.BossSlain
                        ? "Трофей получен: стройте Центральный конвертер на своём острове."
                        : "Прилетите сюда — в конце хода начнётся бой с боссом. Победа даёт технологию «Центральная конверсия» и Центральный конвертер.",
                    "panel-text",
                    _hexPanel);
            }
            else
            {
                var isEmpty = cell.Cleared || cell.IslandCount == 0;
                var row = El("row", _hexPanel);
                Icon(cell.Cleared ? "check" : "skeleton", "face-icon", row);
                Text(Biomes.Get(cell.Biome).Label + (isEmpty ? " · зачищен" : " · диких островов: " + cell.IslandCount),
                    "panel-text", row);

                if (!isEmpty)
                    Text(
                        cell.Activated
                            ? "Острова проснулись: зачистка в конце хода, пока стоите здесь."
                            : "Прилетите сюда — острова проснутся, и в конце хода начнётся зачистка.",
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
                    badge.tooltip = "Фракция: " + faction.Name;
                    _hexPanel.Add(badge);
                    Icon(faction.Icon, "card-icon", badge);
                    var body = El("player-body", badge);
                    Text(
                        faction.Id == FactionId.Helios
                            ? faction.Name + " · " + Factions.NexusArcologyName
                            : faction.Name, "face-amount", body);
                    Text(isHeld || cell.Boss ? "Удерживает остров" : "Был выбит отсюда", "player-meta", body);
                }

                if (owner != null)
                {
                    var row = El("row", _hexPanel);
                    Icon("stronghold", "face-icon", row);
                    Text("Здесь стоит " + owner.Nickname, "panel-text", row).style.color = Props.Hex(owner.Color);
                }

                var trail = El("row", _hexPanel);
                Icon("toxicity", "face-icon", trail);
                Text("Токсичный шлейф: " + cell.ToxicTrail, "panel-text toxic", trail);
                Text("Шанс события из шлейфа: " + JsMath.Round(TrailEvents.EventChance(cell.ToxicTrail) * 100) + "%",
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
                Text("Разведать гекс", "cost-value", scoutButton);
                Icon("scouting", "cost-icon", scoutButton);
                Text(scout.Cost.ToString(), "cost-value", scoutButton);
            }

            if (!isHere)
                Btn(Session.MovedThisTurn ? "Уже перелетали" : "Перелететь сюда", "small-button", _game.FlyToSelected,
                        buttons)
                    .SetEnabled(!isLocked && moveRefusal == null);
        }

        /// <summary>The bottom bar of the global map: what the phase allows, and the way on.</summary>
        private void RefreshWorldBottom()
        {
            Btn("Фракции", "small-button", () =>
            {
                _factionsOpen = true;
                RefreshOverlay();
            }, _bottom);

            if (!Session.IsExplorationOpen)
            {
                Text("Карта мира. Разведка и перелёт откроются в фазе разведки.", "hint", _bottom);

                return;
            }

            Text(
                Session.MovedThisTurn
                    ? "Остров перелетел. Разведайте гексы на границе тумана или закончите фазу."
                    : "Разведайте гекс на границе тумана и перелетите в соседний. Остров, который остался на месте, оставит в гексе свой яд.",
                "hint",
                _bottom);
        }

        /// <summary>Who holds the islands of the world: the six factions, their strengths and weaknesses.</summary>
        private void AddFactions(VisualElement modal)
        {
            var close = _externalClose;
            Text("Фракции", "modal-title", modal);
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
                Text("Сила: " + faction.Strength, "panel-text good", row);
                Text("Слабость: " + faction.Weakness, "panel-text bad", row);
            }

            Btn("Закрыть", "end-button", () =>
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