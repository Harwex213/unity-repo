using System;
using Hexwex.View.Localization;
using System.Collections.Generic;
using Hexwex.Core.Localization;
using Hexwex.View.Root;
using UnityEditor;
using UnityEngine;
using UnityEngine.InputSystem;
using UnityEngine.Rendering;
using UnityEngine.UIElements;

namespace Hexwex.View.Ui
{
    /// <summary>
    ///     The main menu (<c>ui/components/main-menu</c>), after the menus of
    ///     Warcraft III: the logo on the left, and on the right a framed slab that
    ///     hangs on two chains from the top of the screen, with the entries on it as
    ///     gold-rimmed plates and the exit at its foot. It covers the whole game, and
    ///     the game takes no input while it is open.
    ///     Behind it is the prototype's painting of the castle in the clouds, alive
    ///     as the prototype has it: clouds drift, the sun throws rays, banners sway,
    ///     torches flicker, motes rise and the picture follows the pointer a little.
    ///     It lies between two dark bands, as in a cutscene. A start fades the menu
    ///     and the painting out over the freshly created game.
    /// </summary>
    public sealed class MainMenu : MonoBehaviour
    {
        /// <summary>The open menu fades out over this time before the game takes the input.</summary>
        private const float FadeOutSeconds = 0.7f;

        /// <summary>The painting fades in over this time, a little slower than the menu over it, as in the prototype.</summary>
        private const float BackdropFadeInSeconds = 1.2f;

        /// <summary>How fast the parallax catches up with the pointer, per second.</summary>
        private const float PointerEase = 3.6f;

        private static readonly int PointerId = Shader.PropertyToID("_Pointer");
        private static readonly int FadeId = Shader.PropertyToID("_Fade");

        private static string[] DifficultyLabels => new[] { Loc.T("menu.difficulty.easy"), Loc.T("menu.difficulty.normal"), Loc.T("menu.difficulty.hard") };

        [SerializeField] private UIDocument document;
        [SerializeField] private StyleSheet hudStyleSheet;
        [SerializeField] private StyleSheet menuStyleSheet;

        private readonly List<Button> _entryButtons = new();
        private readonly List<Action> _entryRuns = new();
        private int _activeIndex = 1;
        private Transform _backdrop;
        private Material _backdropMaterial;
        private float _closeAt;

        private GameRoot _game;
        private Hud _hud;
        private VisualElement _layout;
        private float _openedAt;
        private VisualElement _overlay;
        private Vector2 _pointer;
        private Action _rebuildOverlay;
        private VisualElement _root;

        private MenuState _state = MenuState.Closed;

        /// <summary>True while the menu covers the game or fades out over it: the game takes no input.</summary>
        public bool HoldsInput => _state != MenuState.Closed;

        public bool IsOpen => _state == MenuState.Open;

        public Difficulty Difficulty { get; private set; } = Difficulty.Normal;

        private void Update()
        {
            UpdateBackdrop();

            if (_state == MenuState.Leaving && Time.unscaledTime >= _closeAt)
            {
                _state = MenuState.Closed;
                _root.style.display = DisplayStyle.None;
                UpdateBackdrop();

                return;
            }

            var keyboard = Keyboard.current;
            if (_state != MenuState.Open || keyboard == null) return;

            var hasOverlay = _overlay.style.display == DisplayStyle.Flex;
            if (keyboard.escapeKey.wasPressedThisFrame && hasOverlay)
            {
                CloseOverlay();

                return;
            }

            if (hasOverlay) return;

            // The arrows (and Home/End) walk the list, Enter runs the highlighted entry.
            if (keyboard.downArrowKey.wasPressedThisFrame)
                SetActive(_activeIndex + 1);
            else if (keyboard.upArrowKey.wasPressedThisFrame)
                SetActive(_activeIndex - 1);
            else if (keyboard.homeKey.wasPressedThisFrame)
                SetActive(0);
            else if (keyboard.endKey.wasPressedThisFrame)
                SetActive(_entryRuns.Count - 1);
            else if (keyboard.enterKey.wasPressedThisFrame || keyboard.numpadEnterKey.wasPressedThisFrame)
                _entryRuns[_activeIndex]();
        }

        public void Bind(GameRoot game, Hud hud)
        {
            _game = game;
            _hud = hud;
            _root = document.rootVisualElement;
            _root.Clear();
            _root.styleSheets.Add(hudStyleSheet);
            _root.styleSheets.Add(menuStyleSheet);
            _root.AddToClassList("main-menu");
            _root.style.display = DisplayStyle.None;
            Build();
        }

        /// <summary>Opens the menu and closes everything the game had open on top of the page.</summary>
        public void Open()
        {
            _state = MenuState.Open;
            _openedAt = Time.unscaledTime;
            _root.style.display = DisplayStyle.Flex;
            _root.RemoveFromClassList("leaving");
            // The menu comes in: it fades up, the title slides in and the slab drops on its chains.
            _root.AddToClassList("entering");
            _root.schedule.Execute(() => _root.RemoveFromClassList("entering")).StartingIn(40);
            CloseOverlay();
            // With the learn guide on, the keyboard starts on the prologue, as the prototype's does.
            var isGuideOn = _game != null && _game.LearnGuide != null && _game.LearnGuide.Guide.Enabled;
            SetActive(isGuideOn ? 0 : _activeIndex);
            _hud.SetVisible(false);
        }

        /// <summary>
        ///     Draws the prototype's painted background, or keeps it out of the way.
        ///     The painting and its life are a shader (<c>Hexwex/MenuBackdrop</c>) on a
        ///     quad that fills the camera's view just past its near plane, so it covers
        ///     the island turning behind. It fades in as the menu opens and out with it.
        /// </summary>
        private void UpdateBackdrop()
        {
            var view = Camera.main;
            var isShown = _state != MenuState.Closed && view != null && (_backdrop != null || BuildBackdrop());
            if (!isShown)
            {
                if (_backdrop != null && _backdrop.gameObject.activeSelf) _backdrop.gameObject.SetActive(false);

                return;
            }

            if (_backdrop.parent != view.transform) _backdrop.SetParent(view.transform, false);

            _backdrop.gameObject.SetActive(true);
            var distance = view.nearClipPlane + 0.02f;
            var tall = 2f * distance * Mathf.Tan(view.fieldOfView * 0.5f * Mathf.Deg2Rad) * 1.02f;
            _backdrop.localPosition = Vector3.forward * distance;
            _backdrop.localRotation = Quaternion.identity;
            _backdrop.localScale = new Vector3(tall * view.aspect, tall, 1f);

            // The parallax follows the pointer, eased. The prototype counts y down the screen.
            var mouse = Mouse.current;
            if (mouse != null && Screen.width > 0 && Screen.height > 0)
            {
                var at = mouse.position.ReadValue();
                // A pointer off the window says nothing about where the player looks: it counts as at the edge.
                var target = new Vector2(Mathf.Clamp(at.x / Screen.width * 2f - 1f, -1f, 1f),
                    Mathf.Clamp(1f - at.y / Screen.height * 2f, -1f, 1f));
                _pointer += (target - _pointer) * (1f - Mathf.Exp(-PointerEase * Time.unscaledDeltaTime));
            }

            var now = Time.unscaledTime;
            var fade = _state == MenuState.Leaving
                ? Mathf.Clamp01((_closeAt - now) / FadeOutSeconds)
                : Mathf.Clamp01((now - _openedAt) / BackdropFadeInSeconds);
            _backdropMaterial.SetVector(PointerId, _pointer);
            _backdropMaterial.SetFloat(FadeId, fade);
        }

        private bool BuildBackdrop()
        {
            var shader = Resources.Load<Shader>("Shaders/HexwexMenuBackdrop");
            var art = Resources.Load<Texture2D>("Menu/menu-bg");
            var mask = Resources.Load<Texture2D>("Menu/menu-bg-mask");
            if (shader == null || art == null || mask == null) return false;

            _backdropMaterial = new Material(shader) { name = "M_MenuBackdrop" };
            _backdropMaterial.SetTexture("_Art", art);
            _backdropMaterial.SetTexture("_Mask", mask);
            _backdropMaterial.SetFloat("_ArtAspect", (float)art.width / art.height);

            var quad = new Mesh { name = "Backdrop" };
            quad.SetVertices(new[]
            {
                new Vector3(-0.5f, -0.5f, 0f), new Vector3(0.5f, -0.5f, 0f), new Vector3(-0.5f, 0.5f, 0f),
                new Vector3(0.5f, 0.5f, 0f)
            });
            quad.SetTriangles(new[] { 0, 2, 1, 1, 2, 3 }, 0);
            quad.bounds = new Bounds(Vector3.zero, Vector3.one * 1000f);

            var made = new GameObject("Menu backdrop");
            made.AddComponent<MeshFilter>().sharedMesh = quad;
            var renderer = made.AddComponent<MeshRenderer>();
            renderer.sharedMaterial = _backdropMaterial;
            renderer.shadowCastingMode = ShadowCastingMode.Off;
            renderer.receiveShadows = false;
            _backdrop = made.transform;
            _root.AddToClassList("painted");

            return true;
        }

        private void Build()
        {
            var shade = Add(_root, "main-menu__shade");
            shade.pickingMode = PickingMode.Ignore;
            Add(_root, "main-menu__band main-menu__band--top").pickingMode = PickingMode.Ignore;
            var foot = Add(_root, "main-menu__band main-menu__band--bottom");
            foot.pickingMode = PickingMode.Ignore;
            Label(foot, Loc.T("menu.version"), "main-menu__version");

            _layout = Add(_root, "main-menu__layout");

            var title = Add(_layout, "main-menu__title-block");
            Label(title, Loc.T("menu.heading"), "main-menu__heading");
            SetIcon(Add(title, "main-menu__logo"), "logo");
            Label(title, Loc.T("menu.subtitle"), "main-menu__subtitle");

            var bar = Add(title, "main-menu-bar");
            Label(bar, Loc.T("menu.difficulty"), "main-menu-bar__label");
            var difficulty = new DropdownField(new List<string>(DifficultyLabels), (int)Difficulty);
            difficulty.AddToClassList("main-menu-bar__select");
            difficulty.tooltip = Loc.T("menu.difficulty_hint");
            difficulty.RegisterValueChangedCallback(change =>
                Difficulty = (Difficulty)Mathf.Max(0, Array.IndexOf(DifficultyLabels, change.newValue)));
            bar.Add(difficulty);
            AddLanguagePicker(bar);
            var chronicle = new Button(OpenFactions) { tooltip = Loc.T("menu.chronicle_hint") };
            chronicle.AddToClassList("main-menu-bar__button");
            bar.Add(chronicle);
            SetIcon(Add(chronicle, "main-menu-bar__icon"), "factions");

            // The slab hangs from the top of the screen on two chains.
            var hang = Add(_layout, "main-menu__hang");
            var chains = Add(hang, "main-menu__chains");
            chains.pickingMode = PickingMode.Ignore;
            chains.Add(new Chain());
            chains.Add(new Chain());

            var panel = Add(hang, "main-menu__panel");
            var inner = Add(panel, "main-menu__panel-inner");
            foreach (var corner in new[] { "top-left", "top-right", "bottom-left", "bottom-right" })
            {
                VisualElement stud = new Stud();
                stud.AddToClassList("main-menu__stud");
                stud.AddToClassList("main-menu__stud--" + corner);
                inner.Add(stud);
            }

            Label(inner, Loc.T("menu.title"), "main-menu__panel-title");
            Add(inner, "main-menu__rule");

            var nav = Add(inner, "main-menu__nav");
            AddEntry(nav, Loc.T("menu.entry.prologue"), Loc.T("menu.entry.tutorial"), "scouting", () => StartGame(true));
            AddEntry(nav, Loc.T("menu.entry.chapter_one"), Loc.T("outcome.new_game"), "stronghold", () => StartGame(false));
            AddEntry(nav, Loc.T("menu.entry.chronicle"), Loc.T("globe.factions"), "factions", OpenFactions);
            AddEntry(nav, Loc.T("menu.entry.archive"), Loc.T("hud.tool.techs"), "technology", OpenTechs);
            AddEntry(nav, Loc.T("menu.entry.epilogue"), Loc.T("menu.entry.credits"), "population", OpenCredits);

            Add(inner, "main-menu__rule");
            var exit = new Button(Exit) { text = Loc.T("menu.exit"), tooltip = Loc.T("menu.exit_hint") };
            exit.AddToClassList("main-menu-button");
            exit.AddToClassList("main-menu-button--exit");
            inner.Add(exit);
            // The emblem sits astride the top of the frame, over everything on it.
            SetIcon(Add(panel, "main-menu__crest"), "logo-mark");
            Add(hang, "main-menu__hang-rest").pickingMode = PickingMode.Ignore;

            _overlay = Add(_root, "overlay");
            _overlay.style.display = DisplayStyle.None;
            // A click on the dark around a window closes it, as in the prototype.
            _overlay.RegisterCallback<PointerDownEvent>(down =>
            {
                if (down.target == _overlay) CloseOverlay();
            });
        }

        /// <summary>
        ///     The language list: every column of the text tables, each named in its own
        ///     language (<c>language.name</c>). A pick redraws the menu and the HUD.
        /// </summary>
        private void AddLanguagePicker(VisualElement bar)
        {
            var languages = new List<string>(Loc.Table.Languages);
            if (languages.Count < 2) return;

            var names = languages.ConvertAll(LanguageName);
            var caption = new Label(Loc.T("menu.language")) { pickingMode = PickingMode.Ignore };
            caption.AddToClassList("main-menu-bar__label");
            caption.AddToClassList("main-menu-bar__label--language");
            bar.Add(caption);
            var picker = new DropdownField(names, Mathf.Max(0, languages.IndexOf(Loc.Language)));
            picker.AddToClassList("main-menu-bar__select");
            picker.AddToClassList("main-menu-bar__select--language");
            picker.tooltip = Loc.T("menu.language_hint");
            picker.RegisterValueChangedCallback(change =>
            {
                var index = names.IndexOf(change.newValue);
                if (index < 0 || languages[index] == Loc.Language) return;

                // Not from inside the picker's own event: the rebuild takes the picker away.
                var language = languages[index];
                _root.schedule.Execute(() => SwitchLanguage(language));
            });
            bar.Add(picker);
        }

        private static string LanguageName(string language)
        {
            return Loc.Table.TryGet(language, "language.name", out var name) ? name : language.ToUpperInvariant();
        }

        private void SwitchLanguage(string language)
        {
            LocBoot.SetLanguage(language);
            Rebuild();
            _hud.Rebuild();
        }

        /// <summary>Builds the menu anew in the current language, keeping it open where it was.</summary>
        private void Rebuild()
        {
            _root.Clear();
            _entryButtons.Clear();
            _entryRuns.Clear();
            _rebuildOverlay = null;
            Build();
            SetActive(_activeIndex);
        }

        private void AddEntry(VisualElement parent, string label, string title, string icon, Action run)
        {
            var index = _entryRuns.Count;
            var entry = new Button(run);
            entry.AddToClassList("main-menu-entry");
            entry.RegisterCallback<PointerEnterEvent>(_ => SetActive(index));
            parent.Add(entry);

            SetIcon(Add(Add(entry, "main-menu-entry__frame"), "main-menu-entry__icon"), icon);
            var text = Add(entry, "main-menu-entry__text");
            // The small gold line, like "Chapter One", over the large white one.
            Label(text, label, "main-menu-entry__label");
            Label(text, title, "main-menu-entry__title");

            _entryButtons.Add(entry);
            _entryRuns.Add(run);
        }

        private void SetActive(int index)
        {
            _activeIndex = (index + _entryRuns.Count) % _entryRuns.Count;
            for (var entry = 0; entry < _entryButtons.Count; entry += 1)
                _entryButtons[entry].EnableInClassList("main-menu-entry--active", entry == _activeIndex);
        }

        /// <summary>
        ///     Starts a new game from the menu. The session is created again, and the
        ///     menu fades out over it.
        /// </summary>
        private void StartGame(bool withGuide)
        {
            if (_state != MenuState.Open) return;

            CloseOverlay();
            _game.NewGame(_game.PendingNickname);
            _hud.SetVisible(true);
            if (withGuide && _game.LearnGuide != null)
                // The intro card opens once the fade-out ends: the guide waits for the menu to close.
                _game.LearnGuide.Guide.Enable();

            _state = MenuState.Leaving;
            _closeAt = Time.unscaledTime + FadeOutSeconds;
            _root.AddToClassList("leaving");
        }

        /// <summary>"Выход". A build quits; the Editor leaves Play mode.</summary>
        private void Exit()
        {
            if (_state != MenuState.Open) return;

#if UNITY_EDITOR
            EditorApplication.isPlaying = false;
#else
            Application.Quit();
#endif
        }

        private void OpenFactions()
        {
            ShowOverlay(() => _hud.BuildFactions(Add(_overlay, "modal wide"), CloseOverlay));
        }

        private void OpenTechs()
        {
            ShowOverlay(() =>
                _hud.BuildTechs(Add(_overlay, "modal wide"), CloseOverlay, () => _rebuildOverlay?.Invoke()));
        }

        /// <summary>The credits of the "Эпилог" entry. The text is a placeholder, as in the prototype.</summary>
        private void OpenCredits()
        {
            ShowOverlay(() =>
            {
                var modal = Add(_overlay, "modal main-menu-credits");
                Label(modal, Loc.T("menu.entry.epilogue"), "main-menu-entry__label");
                Label(modal, Loc.T("menu.entry.credits"), "modal-title");
                foreach (var role in new[] { Loc.T("menu.credits.design"), Loc.T("menu.credits.code"), Loc.T("menu.credits.art") })
                {
                    var row = Add(modal, "main-menu-credits__row");
                    Label(row, role, "main-menu-credits__role");
                    Label(row, Loc.T("menu.credits.team"), "main-menu-credits__name");
                }

                Label(modal, Loc.T("menu.credits.placeholder"), "panel-text");
                var close = new Button(CloseOverlay) { text = Loc.T("common.close") };
                close.AddToClassList("main-menu-button");
                modal.Add(close);
            });
        }

        private void ShowOverlay(Action build)
        {
            if (_state != MenuState.Open) return;

            _rebuildOverlay = () =>
            {
                _overlay.Clear();
                build();
            };
            _overlay.style.display = DisplayStyle.Flex;
            _layout.SetEnabled(false);
            _rebuildOverlay();
        }

        private void CloseOverlay()
        {
            _rebuildOverlay = null;
            _overlay.Clear();
            _overlay.style.display = DisplayStyle.None;
            _layout.SetEnabled(true);
        }

        private static VisualElement Add(VisualElement parent, string classNames)
        {
            var element = new VisualElement();
            foreach (var name in classNames.Split(' ')) element.AddToClassList(name);

            parent.Add(element);

            return element;
        }

        private static void Label(VisualElement parent, string text, string className)
        {
            var label = new Label(text);
            label.AddToClassList(className);
            label.pickingMode = PickingMode.Ignore;
            parent.Add(label);
        }

        private static void SetIcon(VisualElement element, string iconName)
        {
            var texture = Resources.Load<Texture2D>("Icons/" + iconName);
            element.pickingMode = PickingMode.Ignore;
            if (texture != null) element.style.backgroundImage = new StyleBackground(texture);
        }

        private enum MenuState
        {
            Closed,
            Open,

            /// <summary>The fade-out after a start: the game is shown under the menu, and the menu still holds the input.</summary>
            Leaving
        }

        /// <summary>A chain drawn link by link down the whole height of the element: a link seen flat, then one seen edge on.</summary>
        private sealed class Chain : VisualElement
        {
            private static readonly Color Iron = new(0.36f, 0.33f, 0.3f);
            private static readonly Color Shine = new(0.62f, 0.56f, 0.46f);
            private static readonly Color Dark = new(0.07f, 0.06f, 0.06f);

            public Chain()
            {
                AddToClassList("main-menu__chain");
                pickingMode = PickingMode.Ignore;
                generateVisualContent += Draw;
            }

            private void Draw(MeshGenerationContext context)
            {
                var painter = context.painter2D;
                var middle = contentRect.width * 0.5f;
                var height = contentRect.height;
                const float linkLength = 30f;
                const float linkHalf = 8f;
                const float step = 21f;

                // Drawn from the bottom up, so the lowest link always meets the slab whole.
                var index = 0;
                for (var bottom = height + 6f; bottom > -linkLength; bottom -= step)
                {
                    var top = bottom - linkLength;
                    if (index % 2 == 0)
                    {
                        Link(painter, middle, top, bottom, linkHalf, Dark, 7f);
                        Link(painter, middle, top, bottom, linkHalf, Iron, 4.5f);
                        Link(painter, middle - 1f, top + 1f, bottom - 1f, linkHalf - 1f, Shine, 1.2f);
                    }
                    else
                    {
                        Bar(painter, middle, top + 3f, bottom - 3f, Dark, 8f);
                        Bar(painter, middle, top + 4f, bottom - 4f, Iron, 5f);
                        Bar(painter, middle - 1f, top + 5f, bottom - 5f, Shine, 1.2f);
                    }

                    index += 1;
                }
            }

            private static void Link(Painter2D painter, float x, float top, float bottom, float half, Color color,
                float width)
            {
                painter.strokeColor = color;
                painter.lineWidth = width;
                painter.BeginPath();
                painter.MoveTo(new Vector2(x - half, top + half));
                painter.Arc(new Vector2(x, top + half), half, 180f, 360f);
                painter.LineTo(new Vector2(x + half, bottom - half));
                painter.Arc(new Vector2(x, bottom - half), half, 0f, 180f);
                painter.ClosePath();
                painter.Stroke();
            }

            private static void Bar(Painter2D painter, float x, float top, float bottom, Color color, float width)
            {
                painter.strokeColor = color;
                painter.lineWidth = width;
                painter.lineCap = LineCap.Round;
                painter.BeginPath();
                painter.MoveTo(new Vector2(x, top));
                painter.LineTo(new Vector2(x, bottom));
                painter.Stroke();
            }
        }

        /// <summary>A gold hexagonal stud, for the corners of the slab.</summary>
        private sealed class Stud : VisualElement
        {
            private static readonly Color Rim = new(0.35f, 0.25f, 0.08f);
            private static readonly Color Gold = new(0.89f, 0.72f, 0.36f);
            private static readonly Color Light = new(1f, 0.93f, 0.7f);

            public Stud()
            {
                pickingMode = PickingMode.Ignore;
                generateVisualContent += Draw;
            }

            private void Draw(MeshGenerationContext context)
            {
                var painter = context.painter2D;
                var center = contentRect.center;
                var radius = Mathf.Min(contentRect.width, contentRect.height) * 0.5f;
                Hexagon(painter, center, radius, Rim);
                Hexagon(painter, center, radius * 0.8f, Gold);
                Hexagon(painter, center + new Vector2(-radius * 0.12f, -radius * 0.14f), radius * 0.36f, Light);
            }

            private static void Hexagon(Painter2D painter, Vector2 center, float radius, Color color)
            {
                painter.fillColor = color;
                painter.BeginPath();
                for (var corner = 0; corner < 6; corner += 1)
                {
                    var angle = (corner * 60f - 90f) * Mathf.Deg2Rad;
                    var point = center + new Vector2(Mathf.Cos(angle), Mathf.Sin(angle)) * radius;
                    if (corner == 0)
                        painter.MoveTo(point);
                    else
                        painter.LineTo(point);
                }

                painter.ClosePath();
                painter.Fill();
            }
        }
    }
}