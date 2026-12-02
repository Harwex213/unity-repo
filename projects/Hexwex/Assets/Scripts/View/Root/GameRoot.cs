using System.Collections.Generic;
using Hexwex.Core.Economy.Slot;
using Hexwex.Core.Globe;
using Hexwex.Core.Model;
using Hexwex.Core.Session;
using Hexwex.View.Battle;
using Hexwex.View.Cameras;
using Hexwex.View.Globe;
using Hexwex.View.Island;
using Hexwex.View.Ui;
using UnityEngine;
using UnityEngine.InputSystem;

namespace Hexwex.View.Root
{
    /// <summary>
    ///     Runs one session on the island scene. It owns what the prototype kept in
    ///     <c>store/ui-state.ts</c>: the armed building, the tool modes and the
    ///     selection. A click on a hex means what the current stage, phase and mode
    ///     say it means, and every rule is asked of the session.
    /// </summary>
    public sealed partial class GameRoot : MonoBehaviour
    {
        /// <summary>A frame never runs more ticks than this, so a slow frame cannot snowball.</summary>
        private const int MaxTicksPerFrame = 8;

        /// <summary>Degrees per second the camera turns around the island behind the main menu.</summary>
        private const float MenuSpin = 5f;

        /// <summary>The gap between the starts of two buildings in the production reveal.</summary>
        private const float RevealStagger = 0.11f;

        /// <summary>The building's squash-and-stretch pulse.</summary>
        private const float PulseSeconds = 0.42f;

        /// <summary>The plate pops when the pulse releases, this long after the building's start.</summary>
        private const float PlateAtSeconds = 0.22f;

        [SerializeField] private string nickname = GameSession.DefaultNickname;
        [SerializeField] private IslandView islandView;
        [SerializeField] private GlobeView globeView;
        [SerializeField] private BattleView battleView;
        [SerializeField] private Hud hud;
        [SerializeField] private Camera worldCamera;
        [SerializeField] private CameraRig cameraRig;
        [SerializeField] private Light sun;
        [SerializeField] private MainMenu mainMenu;
        [SerializeField] private LearnGuide learnGuide;

        /// <summary>The prototype opens its menu only with the <c>?menu</c> flag. Here the game opens on it unless this is off.</summary>
        [SerializeField] private bool openMenuAtStart = true;

        private readonly HashSet<string> _reachable = new();

        private readonly Dictionary<string, float> _revealDelays = new();
        private float _accumulator;
        private bool _collected;
        private CameraRig.Orbit? _globeOrbit;
        private CameraRig.Orbit? _homeOrbit;
        private CameraRig.Orbit? _islandOrbit;
        private Color _islandSky;
        private Quaternion _islandSunRotation;
        private float _nextBattleHud;
        private float _revealStart;

        public GameSession Session { get; private set; }
        public BuildingId? ArmedBuilding { get; private set; }
        public bool DemolishMode { get; private set; }
        public bool SoilMode { get; private set; }

        /// <summary>The hex the soil cleansing will destroy, once the first click has picked it.</summary>
        public string SoilSacrificeHexId { get; private set; }

        public string SelectedHexId { get; private set; }
        public string HoveredHexId { get; private set; }

        /// <summary>The player's toxicity slot spin, waiting to be shown and dismissed.</summary>
        public SlotSpin PendingSpin { get; private set; }

        /// <summary>What the toxic trail threw at the island, waiting to be shown and dismissed.</summary>
        public TrailEvent PendingTrail { get; private set; }

        /// <summary>The global map is on screen instead of the island.</summary>
        public bool ShowWorld { get; private set; }

        public string SelectedCellId { get; private set; }
        public string HoveredCellId { get; private set; }

        /// <summary>The battle level of the clear phase is on screen.</summary>
        public bool ShowBattle { get; private set; }

        /// <summary>The tax collection is playing: the motes fly, and the game waits for them.</summary>
        public bool Collecting { get; private set; }

        /// <summary>Whose island is open. <c>null</c> means the player's own island.</summary>
        public string ViewedPlayerId { get; private set; }

        /// <summary>The player whose island the island page shows: a rival while visiting, the human otherwise.</summary>
        public Player ViewedPlayer
        {
            get
            {
                var viewed = ViewedPlayerId != null
                    ? Session.Players.Find(player => player.Id == ViewedPlayerId)
                    : null;

                return viewed ?? Session.Human;
            }
        }

        /// <summary>A rival's island is for looking only: nothing on it can be built, razed or picked.</summary>
        public bool IsReadonly => Session != null && ViewedPlayer != Session.Human;

        public bool BattlePaused { get; private set; }

        /// <summary>1 or 2: how many seconds of battle one second of play runs.</summary>
        public int BattleSpeed { get; private set; } = 1;

        /// <summary>The battle's skill waits for a target hex. A click on a hex casts it.</summary>
        public bool SkillArmed { get; private set; }

        /// <summary>The seed typed into the setup bar.</summary>
        public string PendingNickname { get; set; }

        public Camera WorldCamera => worldCamera;

        public GlobeView GlobeView => globeView;

        public LearnGuide LearnGuide => learnGuide;

        public MainMenu Menu => mainMenu;

        public BattleView BattleView => battleView;

        public IslandView IslandView => islandView;

        /// <summary>
        ///     The build and scout phases let the player switch between the island and
        ///     the global map. The phase does not change, and scouting and the flight
        ///     stay locked outside the scout phase.
        /// </summary>
        public bool CanSwitchPage =>
            Session.Stage == GameStage.Play && Session.Outcome == null
                                            && (Session.Phase == Phase.Build || Session.Phase == Phase.Scout);

        private void Start()
        {
            // The island's and the battle's sky; the globe hangs in the night instead.
            _islandSky = worldCamera.backgroundColor;
            hud.Bind(this);
            NewGame(nickname);

            if (learnGuide != null) learnGuide.Bind(this, hud);

            if (mainMenu != null)
            {
                mainMenu.Bind(this, hud);
                if (openMenuAtStart) mainMenu.Open();
            }
        }

        private void Update()
        {
            // Behind the open menu the island turns slowly; the game takes no input until the menu has gone.
            var isMenuOpen = mainMenu != null && mainMenu.IsOpen;
            var isGuideOpen = learnGuide != null && learnGuide.IsOpen;
            cameraRig.Locked = isMenuOpen || isGuideOpen;
            cameraRig.Spin = isMenuOpen ? MenuSpin : 0f;
            if ((mainMenu != null && mainMenu.HoldsInput) || isGuideOpen)
            {
                // A card over the battle holds its clock, but the level stays on screen.
                if (isGuideOpen && ShowBattle && Session != null && Session.Battle != null)
                {
                    cameraRig.Follow = battleView.PlayerCenter(1f);
                    battleView.Draw(1f, worldCamera);
                }

                return;
            }

            var mouse = Mouse.current;
            if (mouse == null || Session == null) return;

            var pointer = mouse.position.ReadValue();
            var overUi = hud.IsPointerOverUi(pointer);
            cameraRig.PointerOverUi = overUi;

            if (ShowBattle)
            {
                UpdateBattle(mouse, pointer, overUi);

                return;
            }

            if (ShowWorld)
            {
                // One sun lights half a planet. Over the globe it follows the camera,
                // so the side the player looks at is always the lit one.
                sun.transform.rotation = worldCamera.transform.rotation * Quaternion.Euler(20f, -28f, 0f);
                UpdateWorld(mouse, pointer, overUi);

                return;
            }

            UpdateReveal();
            if (Collecting) return;

            string underPointer = null;
            if (!overUi && Physics.Raycast(worldCamera.ScreenPointToRay(pointer), out var hit, 500f))
            {
                var handle = hit.collider.GetComponent<HexHandle>();
                underPointer = handle != null ? handle.HexId : null;
            }

            var hovered = HoverAfter(HoveredHexId, overUi, overUi && hud.IsPointerOverHexPanel(pointer), underPointer);

            if (hovered != HoveredHexId)
            {
                HoveredHexId = hovered;
                RenderScene();
                hud.RefreshHexPanel();
            }

            if (mouse.leftButton.wasPressedThisFrame && !overUi) OnHexClicked(hovered);

            var keyboard = Keyboard.current;
            if (keyboard != null && keyboard.escapeKey.wasPressedThisFrame)
            {
                ClearModes();
                Redraw();
            }
        }

        /// <summary>
        ///     The card of the learn guide that belongs to what is on screen now, or
        ///     <c>null</c>. Each phase has its own page, so the card waits for its page
        ///     and its phase. The guide waits for the main menu to close.
        /// </summary>
        public GuideStepId? GuideContext()
        {
            var isMenuUp = mainMenu != null && mainMenu.HoldsInput;
            if (Session == null || Session.Outcome != null || isMenuUp) return null;

            if (ShowBattle) return Session.Phase == Phase.Clear ? GuideStepId.Battle : null;

            if (ShowWorld) return Session.Phase == Phase.Scout ? GuideStepId.Scout : null;

            // The cards of the island page belong to the player's own island.
            if (IsReadonly) return null;

            if (Session.Stage == GameStage.Setup) return GuideStepId.Intro;

            if (Session.Phase == Phase.Build) return GuideStepId.Build;

            return Session.Phase == Phase.Tax ? GuideStepId.Tax : null;
        }

        /// <summary>A fresh session. The nickname is the seed: the same name grows the same island.</summary>
        public void NewGame(string seed)
        {
            if (Session != null)
            {
                Session.Changed -= Redraw;
                Session.Notice -= hud.ShowNotice;
            }

            islandView.Clear();
            globeView.Clear();
            SetBattleShown(false);
            Session = new GameSession(seed);
            Session.Changed += Redraw;
            Session.Notice += hud.ShowNotice;
            PendingNickname = Session.Nickname;
            Collecting = false;
            _collected = false;
            _revealDelays.Clear();
            ViewedPlayerId = null;
            PendingSpin = null;
            PendingTrail = null;
            HoveredHexId = null;
            HoveredCellId = null;
            SelectedCellId = null;
            _globeOrbit = null;
            SetWorldShown(false);
            ClearModes();
            Redraw();
        }

        public void StartGame()
        {
            Session.StartGame();
        }

        public void Redraw()
        {
            RenderScene();
            hud.Refresh();
        }

        /// <summary>Only the page on screen is active: the island, the globe or the battle level.</summary>
        private void ApplyPages()
        {
            islandView.gameObject.SetActive(!ShowWorld && !ShowBattle);
            globeView.gameObject.SetActive(ShowWorld && !ShowBattle);
            battleView.gameObject.SetActive(ShowBattle);
            // The globe hangs in the night, as in the prototype; the island and the battle are under the day sky.
            worldCamera.backgroundColor = ShowWorld && !ShowBattle ? GlobeView.Sky : _islandSky;
        }

        private void RenderScene()
        {
            // The battle is drawn every frame from the sim, not from the session's changes.
            if (ShowBattle) return;

            if (ShowWorld)
            {
                // The cells the island can reach are lit only while the flight is open.
                _reachable.Clear();
                if (Session.IsExplorationOpen)
                    _reachable.UnionWith(WorldRules.ReachableCellIds(Session.World, Session.Human.CellId,
                        Session.MovedThisTurn));

                globeView.Render(Session.World, Session.Players, CellMarkOf);

                return;
            }

            islandView.Render(ViewedPlayer, MarkOf);
        }

        /// <summary>
        ///     Which hex is hovered after this frame. Over the HUD nothing is, except over
        ///     the hex panel: it floats over the hex it is about and near the top of the
        ///     screen can cover that hex, so a hover that moved onto it keeps its hex.
        ///     Dropping it there hid the panel, which uncovered the hex, which showed the
        ///     panel again: the panel blinked every frame.
        /// </summary>
        public static string HoverAfter(string current, bool overUi, bool overHexPanel, string underPointer)
        {
            if (overUi) return overHexPanel ? current : null;

            return underPointer;
        }
    }
}