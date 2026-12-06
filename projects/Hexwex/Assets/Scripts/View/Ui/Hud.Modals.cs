using Hexwex.Core.Catalog;
using Hexwex.Core.Economy.Slot;
using Hexwex.Core.Localization;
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
                Btn(Loc.T("common.ok"), "end-button", _game.DismissTrail, modal);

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
            var title = outcome.Kind == GameOutcomeKind.Defeat ? Loc.T("outcome.defeat") :
                outcome.Kind == GameOutcomeKind.Shared ? Loc.T("outcome.shared") : Loc.T("outcome.victory");
            Text(title, outcome.Kind == GameOutcomeKind.Defeat ? "modal-title bad" : "modal-title good", modal);
            Text(Loc.F("outcome.line", DescribeReason(outcome.Reason), outcome.Turn), "panel-text", modal);
            Btn(Loc.T("outcome.new_game"), "end-button", () => _game.NewGame(Session.Nickname), modal);
        }

        private static string DescribeReason(GameOutcomeReason reason)
        {
            switch (reason)
            {
                case GameOutcomeReason.Converter: return Loc.T("outcome.reason.converter");
                case GameOutcomeReason.SharedConverter: return Loc.T("outcome.reason.shared_converter");
                case GameOutcomeReason.Elimination: return Loc.T("outcome.reason.elimination");
                case GameOutcomeReason.Ruined: return Loc.T("outcome.reason.ruined");
                case GameOutcomeReason.NoBuildings: return Loc.T("outcome.reason.no_buildings");
                default: return Loc.T("outcome.reason.rival_converter");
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
            Text(Loc.F("techs.title", Session.Human.Resources[ResourceId.Science]), "modal-title", modal);
            var list = new ScrollView();
            list.AddToClassList("tech-list");
            modal.Add(list);

            foreach (var tech in Techs.All)
            {
                var current = tech;
                var owned = Session.Researched.Contains(tech.Id);
                var available = Techs.IsAvailable(tech, Session.Researched);
                var state = owned ? Loc.T("techs.owned") :
                    tech.Trophy ? Loc.T("techs.trophy") :
                    available ? Loc.F("techs.cost", tech.Cost) : Loc.T("techs.unavailable");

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

            Btn(Loc.T("common.close"), "end-button", () =>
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