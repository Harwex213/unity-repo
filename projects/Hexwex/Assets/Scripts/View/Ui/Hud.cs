using System;
using System.Collections.Generic;
using Hexwex.Core.Localization;
using Hexwex.Core.Model;
using Hexwex.Core.Session;
using Hexwex.View.Root;
using UnityEngine;
using UnityEngine.UIElements;

namespace Hexwex.View.Ui
{
    /// <summary>
    ///     The HUD of the island scene, built in UI Toolkit. It stands where the
    ///     prototype's React components stood, with the same contract: it reads the
    ///     session, and it changes nothing except through the actions of
    ///     <see cref="GameRoot" /> and the session. <see cref="Refresh" /> rebuilds the
    ///     panels from the current state. The styles are in <c>Assets/UI/Hud.uss</c>.
    /// </summary>
    public sealed partial class Hud : MonoBehaviour
    {
        private const float NoticeSeconds = 3.2f;

        private static string PhaseRefusal => Loc.T("hud.build_phase_only");

        [SerializeField] private UIDocument document;
        [SerializeField] private StyleSheet styleSheet;

        private readonly Dictionary<string, Texture2D> _icons = new();
        private readonly List<KeyValuePair<string, VisualElement>> _plateByHex = new();
        private string _battleBottomKey;
        private VisualElement _bottom;
        private Action _externalClose;
        private Action _externalRefresh;
        private bool _factionsOpen;

        private GameRoot _game;
        private VisualElement _hexPanel;
        private Label _notice;
        private float _noticeUntil;
        private VisualElement _overlay;
        private VisualElement _plates;
        private VisualElement _players;
        private VisualElement _resources;
        private VisualElement _root;
        private VisualElement _status;
        private bool _techsOpen;

        private GameSession Session => _game.Session;

        private void Update()
        {
            if (_root != null && _game != null && Session != null) PlaceHexPanel();

            // A hover card whose owner was rebuilt away has nothing to stand over.
            if (_hintOwner != null && _hintOwner.panel == null) CloseHint(_hintOwner);

            if (_notice != null && _notice.style.display == DisplayStyle.Flex && Time.unscaledTime > _noticeUntil)
                _notice.style.display = DisplayStyle.None;
        }

        public void Bind(GameRoot game)
        {
            _game = game;
            _root = document.rootVisualElement;
            _root.Clear();
            if (!_root.styleSheets.Contains(styleSheet)) _root.styleSheets.Add(styleSheet);
            _root.AddToClassList("hud");
            _root.pickingMode = PickingMode.Ignore;

            _plates = Layer("plates");
            BuildFrame();

            _notice = new Label();
            _notice.AddToClassList("notice");
            _notice.pickingMode = PickingMode.Ignore;
            _notice.style.display = DisplayStyle.None;
            _root.Add(_notice);

            _overlay = El("overlay", _root);
            _overlay.style.display = DisplayStyle.None;
        }

        /// <summary>Builds the HUD anew, as after the language changed. What is shown stays shown.</summary>
        public void Rebuild()
        {
            if (_game == null) return;

            var display = _root.style.display;
            _battleBottomKey = null;
            _spinShown = null;
            _hintOwner = null;
            Bind(_game);
            _root.style.display = display;
            Refresh();
        }

        /// <summary>Hides the whole HUD, as while the main menu covers the game.</summary>
        public void SetVisible(bool isVisible)
        {
            if (_root != null) _root.style.display = isVisible ? DisplayStyle.Flex : DisplayStyle.None;
        }

        /// <summary>
        ///     The part of the HUD a card of the learn guide talks about, or <c>null</c>
        ///     for a card that stands in the middle of the screen.
        /// </summary>
        public VisualElement GuideAnchor(GuideStepId stepId)
        {
            switch (stepId)
            {
                case GuideStepId.Build: return _buildRow != null ? _buildRow.Q(className: "cards") : null;
                case GuideStepId.Tax: return _resources;
                case GuideStepId.Scout: return _hexPanel;
                case GuideStepId.Battle: return _bottom != null ? _bottom.Q(className: "hint") : null;
                default: return null;
            }
        }

        /// <summary>The factions list, built into a modal that someone else owns: the main menu.</summary>
        public void BuildFactions(VisualElement modal, Action close)
        {
            _externalClose = close;
            AddFactions(modal);
            _externalClose = null;
        }

        /// <summary>The technology tree, built into a modal that someone else owns: the main menu.</summary>
        public void BuildTechs(VisualElement modal, Action close, Action refresh)
        {
            _externalClose = close;
            _externalRefresh = refresh;
            AddTechs(modal);
            _externalClose = null;
            _externalRefresh = null;
        }

        public void ShowNotice(string message)
        {
            if (_notice == null) return;

            _notice.text = message;
            _notice.style.display = DisplayStyle.Flex;
            _noticeUntil = Time.unscaledTime + NoticeSeconds;
        }

        /// <summary>
        ///     Whether the hex panel is under the pointer. The panel floats over the hex it
        ///     is about, and near the top of the screen it can cover that hex: a hover that
        ///     moved onto it keeps its hex, or the panel would hide and come back every frame.
        /// </summary>
        public bool IsPointerOverHexPanel(Vector2 screenPosition)
        {
            var panel = _root != null ? _root.panel : null;
            if (panel == null || _hexPanel == null || _hexPanel.style.display == DisplayStyle.None) return false;

            var flipped = new Vector2(screenPosition.x, Screen.height - screenPosition.y);
            for (var picked = panel.Pick(RuntimePanelUtils.ScreenToPanel(panel, flipped));
                 picked != null;
                 picked = picked.parent)
                if (picked == _hexPanel)
                    return true;

            return false;
        }

        /// <summary>Whether a HUD panel is under the pointer, so the click must not reach the island.</summary>
        public bool IsPointerOverUi(Vector2 screenPosition)
        {
            var panel = _root != null ? _root.panel : null;
            if (panel == null) return false;

            var flipped = new Vector2(screenPosition.x, Screen.height - screenPosition.y);

            return panel.Pick(RuntimePanelUtils.ScreenToPanel(panel, flipped)) != null;
        }

        public void Refresh()
        {
            if (_root == null || Session == null) return;

            RefreshResources();
            RefreshTurn();
            RefreshTopRight();
            RefreshToxic();
            RefreshPlayers();
            RefreshHexPanel();
            RefreshBottom();
            RefreshEndTurn();
            RefreshPlates();
            RefreshOverlay();
        }

        private void RefreshBottom()
        {
            _bottom.Clear();
            var isBuilding = false;
            RefreshBottomContent(ref isBuilding);
            RefreshBuildRow(isBuilding && Session.Outcome == null);
            // The message bar shows only when it has something to say, over the building bar when that is up.
            _bottom.style.bottom = isBuilding ? 224f : 16f;
            // In battle there are no resources beside it, so the bar may run wider.
            _bottom.EnableInClassList("wide", _game.ShowBattle);
            _bottom.style.display = Session.Outcome == null && _bottom.childCount > 0
                ? DisplayStyle.Flex
                : DisplayStyle.None;
        }

        private void RefreshBottomContent(ref bool isBuilding)
        {
            if (_game.IsReadonly && !_game.ShowWorld && !_game.ShowBattle)
            {
                Text(Loc.F("hud.viewing_island", _game.ViewedPlayer.Nickname), "hint", _bottom);
                Btn(Loc.T("hud.back_to_own_island"), "end-button", () => _game.ViewIsland(null), _bottom);

                return;
            }

            if (Session.Stage == GameStage.Setup)
            {
                Text(
                    Session.Human.StrongholdHexId == null
                        ? Loc.T("hud.setup.place_stronghold")
                        : Loc.T("hud.setup.move_stronghold"), "hint", _bottom);
                var seed = new TextField { value = _game.PendingNickname ?? "" };
                seed.AddToClassList("seed-field");
                seed.RegisterValueChangedCallback(change => _game.PendingNickname = change.newValue);
                _bottom.Add(seed);
                Btn(Loc.T("hud.setup.new_island"), "small-button", () => _game.NewGame(_game.PendingNickname), _bottom);
                Btn(Loc.T("hud.setup.start"), "end-button", _game.StartGame, _bottom).SetEnabled(Session.Human.StrongholdHexId != null);

                return;
            }

            if (_game.ShowBattle)
            {
                RefreshBattleBottom();

                return;
            }

            if (_game.ShowWorld)
            {
                RefreshWorldBottom();

                return;
            }

            if (Session.Phase == Phase.Scout)
            {
                Text(Loc.T("hud.scout_on_globe"), "hint", _bottom);

                return;
            }

            if (Session.Phase == Phase.Tax)
            {
                Text(Loc.T("hud.tax.dice_rolled"), "hint", _bottom);

                return;
            }

            isBuilding = true;
            if (_game.SoilMode)
                Text(
                    _game.SoilSacrificeHexId == null
                        ? Loc.T("hud.soil.pick_sacrifice")
                        : Loc.T("hud.soil.pick_target"), "hint", _bottom);
            else if (_game.DemolishMode) Text(Loc.T("hud.demolish.hint"), "hint", _bottom);
        }
    }
}