using Hexwex.Core.Catalog;
using Hexwex.Core.Economy.Slot;
using Hexwex.Core.Model;
using Hexwex.Core.Session;
using UnityEngine.UIElements;

namespace Hexwex.View.Ui
{
    public partial class Hud
    {
        /// <summary>
        ///     The end screen, the slot's spin, the trail's event, the factions or the technology tree, in that order of
        ///     precedence.
        /// </summary>
        private void RefreshOverlay()
        {
            _overlay.Clear();

            if (Session.Outcome != null)
            {
                _overlay.style.display = DisplayStyle.Flex;
                AddOutcome(El("modal", _overlay), Session.Outcome);

                return;
            }

            if (_game.PendingSpin != null)
            {
                _overlay.style.display = DisplayStyle.Flex;
                AddSpin(El("modal", _overlay), _game.PendingSpin);

                return;
            }

            if (_game.PendingTrail != null)
            {
                _overlay.style.display = DisplayStyle.Flex;
                var modal = El("modal", _overlay);
                Text(_game.PendingTrail.Title, "modal-title bad", modal);
                Text(_game.PendingTrail.Text, "panel-text", modal);
                Btn("Ясно", "end-button", _game.DismissTrail, modal);

                return;
            }

            if (_game.ShowBattle && Session.BattleResult != null)
            {
                _overlay.style.display = DisplayStyle.Flex;
                AddBattleResult(El("modal wide", _overlay), Session.BattleResult);

                return;
            }

            if (_factionsOpen)
            {
                _overlay.style.display = DisplayStyle.Flex;
                AddFactions(El("modal wide", _overlay));

                return;
            }

            if (_techsOpen)
            {
                _overlay.style.display = DisplayStyle.Flex;
                AddTechs(El("modal wide", _overlay));

                return;
            }

            _overlay.style.display = DisplayStyle.None;
        }

        private void AddOutcome(VisualElement modal, GameOutcome outcome)
        {
            var title = outcome.Kind == GameOutcomeKind.Defeat ? "Поражение" :
                outcome.Kind == GameOutcomeKind.Shared ? "Общая победа" : "Победа";
            Text(title, outcome.Kind == GameOutcomeKind.Defeat ? "modal-title bad" : "modal-title good", modal);
            Text(DescribeReason(outcome.Reason) + " Ход " + outcome.Turn + ".", "panel-text", modal);
            Btn("Новая игра", "end-button", () => _game.NewGame(Session.Nickname), modal);
        }

        private static string DescribeReason(GameOutcomeReason reason)
        {
            switch (reason)
            {
                case GameOutcomeReason.Converter: return "Центральный конвертер построен: яд побеждён.";
                case GameOutcomeReason.SharedConverter: return "Конвертер построен в один ход с соперником.";
                case GameOutcomeReason.Elimination: return "Все соперники выбыли.";
                case GameOutcomeReason.Ruined: return "Твердыня лежит в руинах.";
                case GameOutcomeReason.NoBuildings: return "На острове не осталось ни одного здания.";
                default: return "Соперник построил Центральный конвертер раньше.";
            }
        }

        private static string SymbolIcon(SlotSymbol symbol)
        {
            switch (symbol)
            {
                case SlotSymbol.Gear: return "technology";
                case SlotSymbol.Coin: return "coin";
                case SlotSymbol.Skull: return "dead";
                default: return "poison";
            }
        }

        private void AddTechs(VisualElement modal)
        {
            var close = _externalClose;
            var refresh = _externalRefresh;
            Text("Технологии · наука " + Session.Human.Resources[ResourceId.Science], "modal-title", modal);
            var list = new ScrollView();
            list.AddToClassList("tech-list");
            modal.Add(list);

            foreach (var tech in Techs.All)
            {
                var current = tech;
                var owned = Session.Researched.Contains(tech.Id);
                var available = Techs.IsAvailable(tech, Session.Researched);
                var state = owned ? "изучено" :
                    tech.Trophy ? "трофей босса" :
                    available ? tech.Cost + " науки" : "недоступно";

                var row = new Button(() =>
                {
                    Session.Research(current.Id);
                    (refresh ?? RefreshOverlay)();
                });
                row.AddToClassList("tech");
                row.AddToClassList(owned ? "owned" : available ? "available" : "locked");
                row.SetEnabled(available);
                list.Add(row);

                var head = El("row", row);
                Text(tech.Label, "face-amount", head);
                Text(state, "face-note", head);
                Text(tech.Description, "panel-text", row);
            }

            Btn("Закрыть", "end-button", () =>
            {
                if (close != null)
                {
                    close();

                    return;
                }

                _techsOpen = false;
                RefreshOverlay();
            }, modal);
        }
    }
}