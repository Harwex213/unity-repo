using System;
using System.Collections.Generic;
using System.IO;
using System.Linq;
using Hexwex.Core.Battle.Level;
using Hexwex.Core.Catalog;
using Hexwex.Core.Economy;
using Hexwex.Core.Island.Forge;
using Hexwex.Core.Model;
using Hexwex.View.Cameras;
using Hexwex.View.Island;
using UnityEditor;
using UnityEngine;
using UnityEngine.InputSystem;
using UnityEngine.UIElements;
using Random = UnityEngine.Random;

namespace Hexwex.Dev.Tools
{
    /// <summary>
    ///     The island generator: a scene of its own, not part of the game
    ///     (<c>Assets/Dev/Scenes/IslandGenerator.unity</c>). On the left a panel holds the
    ///     settings of a set of islands: a seed and any number of island types, each
    ///     with how many islands of it to make, their size and shape, the biomes they
    ///     are made of and in what amounts, how the biomes lie together, toxicity and
    ///     buildings already standing. A type is a player's island, an enemy's or a
    ///     plain one, and the first two have settings of their own
    ///     (<c>IslandGeneratorWindow.Kinds.cs</c>). On the right every island of the set is drawn
    ///     with the game's own island renderer, in a grid.
    ///     "Сохранить" writes the set as JSON (<see cref="IslandSetFile" />): its settings,
    ///     so it can be opened here again, and its islands hex by hex, for the game.
    /// </summary>
    public sealed partial class IslandGeneratorWindow : MonoBehaviour
    {
        /// <summary>The grid draws at most this many islands; the file still holds them all.</summary>
        private const int MaxPreviewIslands = 36;

        /// <summary>A change rebuilds the islands this long after the last keystroke.</summary>
        private const float RebuildDelay = 0.35f;

        [SerializeField] private UIDocument document;
        [SerializeField] private StyleSheet styleSheet;
        [SerializeField] private Material surfaceMaterial;
        [SerializeField] private CameraRig cameraRig;
        [SerializeField] private Camera worldCamera;
        private readonly List<Vector3> _anchors = new();

        /// <summary>The middle of every island drawn.</summary>
        private readonly List<Vector3> _centres = new();

        private readonly IslandSetSpec _spec = new();
        private readonly List<Label> _tags = new();
        private readonly List<IslandView> _views = new();
        private bool _autoRebuild = true;
        private Label _details;
        private string _fileName = "islands";
        private DropdownField _files;
        private List<ForgedIsland> _islands = new();
        private VisualElement _panel;

        /// <summary>The grid the camera was last aimed at: how many islands, and how wide a cell.</summary>
        private Vector2 _framed;

        private float _rebuildAt = -1f;
        private VisualElement _recipes;

        private VisualElement _root;
        private int _selected;
        private Label _status;
        private VisualElement _tagLayer;

        private void Start()
        {
            _spec.Recipes.Add(NewPlayerRecipe());
            _spec.Recipes.Add(NewEnemyRecipe(1));
            _spec.Recipes.Add(NewEnemyRecipe(4));
            _spec.Recipes[1].Name = "Слабый враг";
            _spec.Recipes[2].Name = "Сильный враг";
            BuildPanel();
            Rebuild();
        }

        private void Update()
        {
            if (_rebuildAt >= 0f && Time.unscaledTime >= _rebuildAt)
            {
                _rebuildAt = -1f;
                Rebuild();
            }

            if (cameraRig != null && _root != null && _root.panel != null)
            {
                var pointer = Mouse.current != null ? Mouse.current.position.ReadValue() : Vector2.zero;
                var flipped = new Vector2(pointer.x, Screen.height - pointer.y);
                var panelPoint = RuntimePanelUtils.ScreenToPanel(_root.panel, flipped);
                cameraRig.PointerOverUi = _panel.worldBound.Contains(panelPoint);
                if (!cameraRig.PointerOverUi) ClickHexes(pointer, panelPoint);
            }

            PlaceTags();
        }

        /* ---------- generation and the preview ---------- */

        /// <summary>Grows the set from the settings and draws it.</summary>
        private void Rebuild()
        {
            try
            {
                _islands = IslandForge.Generate(_spec);
            }
            catch (Exception exception)
            {
                SetStatus("Ошибка генерации: " + exception.Message, true);

                return;
            }

            Draw();
            var hexes = _islands.Sum(island => island.Hexes.Count);
            var preview = _islands.Count > MaxPreviewIslands ? " · показаны первые " + MaxPreviewIslands : "";
            SetStatus("Островов: " + _islands.Count + " · гексов: " + hexes + preview, false);
            _selected = Mathf.Clamp(_selected, 0, Mathf.Max(0, _islands.Count - 1));
            ShowDetails();
        }

        /// <summary>Lays the islands out in a grid, each on its own renderer, and names them.</summary>
        private void Draw()
        {
            foreach (var view in _views) Destroy(view.gameObject);

            _views.Clear();
            _anchors.Clear();
            _centres.Clear();
            foreach (var tag in _tags) tag.RemoveFromHierarchy();

            _tags.Clear();

            var shown = _islands.Take(MaxPreviewIslands).ToList();
            if (shown.Count == 0) return;

            // One cell of the grid holds the widest island, with a gap.
            var reach = 0f;
            foreach (var island in shown)
            {
                var centre = Centre(island);
                foreach (var hex in island.Hexes)
                    reach = Mathf.Max(reach, (HexMeshes.WorldPosition(hex.Q, hex.R) - centre).magnitude);
            }

            var cell = reach * 2f + 4f;
            var columns = Mathf.CeilToInt(Mathf.Sqrt(shown.Count));
            for (var index = 0; index < shown.Count; index += 1)
            {
                var offset = new Vector3(index % columns * cell, 0f, -(index / columns) * cell);
                var holder = new GameObject(shown[index].Name);
                holder.transform.SetParent(transform, false);
                holder.transform.localPosition = offset - Centre(shown[index]);
                var view = holder.AddComponent<IslandView>();
                view.SurfaceMaterial = surfaceMaterial;
                view.BuildSpeed = 0f;
                view.Render(new Player { Id = "preview" + index, Hexes = shown[index].Hexes, StrongholdHexId = shown[index].StrongholdHexId }, null);
                EnemyPreview.Dress(shown[index], view, surfaceMaterial);
                _views.Add(view);
                _centres.Add(transform.TransformPoint(offset));
                _anchors.Add(_centres[index] + Vector3.up * 2.2f + Vector3.forward * (reach * 0.6f));

                var number = index;
                var tag = new Label(TagText(shown[index]));
                tag.AddToClassList("generator-tag");
                tag.AddToClassList(KindClass(shown[index].Kind));
                tag.RegisterCallback<ClickEvent>(_ => Select(number));
                _tagLayer.Add(tag);
                _tags.Add(tag);
            }

            // A tweak of the settings leaves the camera where the user put it; only another grid aims it anew.
            var isSameGrid = Mathf.Approximately(_framed.x, shown.Count) && Mathf.Abs(_framed.y - cell) < cell * 0.3f;
            if (cameraRig != null && !isSameGrid)
            {
                _framed = new Vector2(shown.Count, cell);
                var orbit = cameraRig.Current;
                var rows = Mathf.CeilToInt(shown.Count / (float)columns);
                orbit.Distance = Mathf.Max(columns, rows) * cell * 0.8f + 4f;
                orbit.Target = BesidePanel(new Vector3((columns - 1) * cell * 0.5f, 0f, -(rows - 1) * cell * 0.5f), orbit);
                orbit.MinDistance = 3f;
                orbit.MaxDistance = 400f;
                orbit.PanLimit = 1000f;
                cameraRig.Current = orbit;
            }
        }

        private void PlaceTags()
        {
            if (worldCamera == null || _root == null || _root.panel == null) return;

            for (var index = 0; index < _tags.Count && index < _anchors.Count; index += 1)
            {
                var isAhead = worldCamera.WorldToViewportPoint(_anchors[index]).z > 0f;
                _tags[index].style.display = isAhead ? DisplayStyle.Flex : DisplayStyle.None;
                if (isAhead)
                {
                    var at = RuntimePanelUtils.CameraTransformWorldToPanel(_root.panel, _anchors[index], worldCamera);
                    _tags[index].style.left = at.x;
                    _tags[index].style.top = at.y;
                }

                _tags[index].EnableInClassList("selected", index == _selected);
            }
        }

        /// <summary>Picks an island: its numbers show in the panel, and the camera flies to it.</summary>
        private void Select(int index)
        {
            _selected = index;
            ShowDetails();
            if (cameraRig != null && index < _views.Count)
            {
                var orbit = cameraRig.Current;
                orbit.Distance = 16f;
                orbit.Target = BesidePanel(_centres[index], orbit);
                cameraRig.Current = orbit;
            }
        }

        private void ShowDetails()
        {
            if (_details == null) return;

            if (_islands.Count == 0)
            {
                _details.text = "Нет островов: добавьте тип и задайте количество.";
                ShowPickRow();

                return;
            }

            var island = _islands[_selected];
            var counts = island.BiomeCounts();
            var biomes = Biomes.All.Where(biome => counts[(int)biome.Id] > 0)
                .OrderByDescending(biome => counts[(int)biome.Id])
                .Select(biome => biome.Label + " " + counts[(int)biome.Id]);
            var built = island.Hexes.Count(hex => hex.Building.HasValue);
            var toxicity = island.Hexes.Count > 0 ? island.Hexes.Average(hex => hex.Toxicity) : 0;
            _details.text = island.Name + ": " + island.Hexes.Count + " гексов, зданий " + built +
                            ", токсичность в среднем " + toxicity.ToString("0") + "%\n" + string.Join(" · ", biomes) + KindDetails(island);
            ShowPickRow();
        }

        private void SetStatus(string text, bool isError)
        {
            if (_status != null)
            {
                _status.text = text;
                _status.EnableInClassList("error", isError);
            }
        }

        /// <summary>A setting changed: rebuild soon, once the typing has stopped.</summary>
        private void Changed()
        {
            if (_autoRebuild) _rebuildAt = Time.unscaledTime + RebuildDelay;
        }

        /* ---------- the panel ---------- */

        private void BuildPanel()
        {
            _root = document.rootVisualElement;
            _root.Clear();
            if (styleSheet != null) _root.styleSheets.Add(styleSheet);

            _root.AddToClassList("generator");
            _tagLayer = Add(_root, "generator-tags");
            _tagLayer.pickingMode = PickingMode.Ignore;

            _panel = Add(_root, "generator-panel");
            Text(_panel, "Генератор островов", "generator-title");
            Text(_panel, "Не часть игры: здесь собираются наборы островов, которые игра потом загружает из файла.",
                "generator-note");

            var scroll = new ScrollView(ScrollViewMode.Vertical);
            scroll.AddToClassList("generator-scroll");
            _panel.Add(scroll);

            var set = Section(scroll, "Набор");
            var seed = new TextField("Сид мира") { value = _spec.Seed };
            seed.RegisterValueChangedCallback(change =>
            {
                _spec.Seed = change.newValue;
                Changed();
            });
            set.Add(seed);
            var seedRow = Add(set, "generator-row");
            Button("Случайный сид", seedRow, () =>
            {
                _spec.Seed = "seed-" + Random.Range(1000, 99999);
                seed.SetValueWithoutNotify(_spec.Seed);
                Rebuild();
            });
            var auto = new Toggle("Перестраивать сразу") { value = _autoRebuild };
            auto.RegisterValueChangedCallback(change => _autoRebuild = change.newValue);
            seedRow.Add(auto);

            _recipes = Add(scroll, "generator-recipes");
            RebuildRecipes();
            var addRow = Add(scroll, "generator-row");
            AddType("+ Игрок", NewPlayerRecipe);
            AddType("+ Враг", () => NewEnemyRecipe(1));
            AddType("+ Обычный", () => new IslandRecipe { Name = "Тип " + (_spec.Recipes.Count + 1) });

            void AddType(string label, Func<IslandRecipe> create)
            {
                Button(label, addRow, () =>
                {
                    _spec.Recipes.Add(create());
                    RebuildRecipes();
                    Changed();
                }).AddToClassList("generator-add");
            }

            var file = Section(_panel, "Файл");
            var name = new TextField("Имя файла") { value = _fileName };
            name.RegisterValueChangedCallback(change => _fileName = change.newValue);
            file.Add(name);
            var fileRow = Add(file, "generator-row");
            Button("Сгенерировать", fileRow, Rebuild).AddToClassList("primary");
            Button("Сохранить", fileRow, Save).AddToClassList("primary");
            var openRow = Add(file, "generator-row");
            _files = new DropdownField("Открыть", new List<string>(), 0);
            _files.AddToClassList("generator-files");
            openRow.Add(_files);
            Button("Открыть", openRow, () => Open(_files.value));
            RefreshFiles();

            _status = Text(_panel, "", "generator-status");
            _details = Text(_panel, "", "generator-details");
            BuildPickRow();
        }

        private void RebuildRecipes()
        {
            _recipes.Clear();
            for (var index = 0; index < _spec.Recipes.Count; index += 1) RecipeCard(_spec.Recipes[index], index);
        }

        /// <summary>The settings of one island type.</summary>
        private void RecipeCard(IslandRecipe recipe, int index)
        {
            var card = new Foldout
            {
                text = (string.IsNullOrWhiteSpace(recipe.Name) ? "Тип" : recipe.Name) + " × " + recipe.Count,
                value = true
            };
            card.AddToClassList("generator-card");
            card.AddToClassList(KindClass(recipe.Kind));
            _recipes.Add(card);

            var kind = new DropdownField("Вид", KindLabels, (int)recipe.Kind);
            kind.RegisterValueChangedCallback(_ =>
            {
                recipe.Kind = (IslandKind)kind.index;
                // Another kind has other fields.
                RebuildRecipes();
                Changed();
            });
            card.Add(kind);

            var name = new TextField("Название") { value = recipe.Name };
            name.RegisterValueChangedCallback(change =>
            {
                recipe.Name = change.newValue;
                card.text = recipe.Name + " × " + recipe.Count;
                Changed();
            });
            card.Add(name);

            var count = new IntegerField("Островов этого типа") { value = recipe.Count };
            count.RegisterValueChangedCallback(change =>
            {
                recipe.Count = Mathf.Clamp(change.newValue, 0, 200);
                card.text = recipe.Name + " × " + recipe.Count;
                Changed();
            });
            card.Add(count);

            var mode = new DropdownField("Биомы задаются", new List<string> { "Долями (вес)", "Точным числом гексов" },
                recipe.Mode == BiomeAmountMode.Count ? 1 : 0);
            card.Add(mode);

            var size = new IntegerField("Размер, гексов (" + IslandRecipe.MinSize + "–" + IslandRecipe.MaxSize + ")")
                { value = recipe.Size };
            size.RegisterValueChangedCallback(change =>
            {
                recipe.Size = Mathf.Clamp(change.newValue, IslandRecipe.MinSize, IslandRecipe.MaxSize);
                Changed();
            });
            card.Add(size);
            var sizeNote = Text(card, "", "generator-hint");

            if (recipe.Kind == IslandKind.Player) PlayerFields(card, recipe);
            if (recipe.Kind == IslandKind.Enemy) EnemyFields(card, recipe, () => UpdateSizeNote());

            Text(card, "Земля", "generator-subtitle");
            var shape = new DropdownField("Фигура", ShapeLabels, (int)recipe.Shape);
            shape.RegisterValueChangedCallback(_ =>
            {
                recipe.Shape = (IslandShape)shape.index;
                Changed();
            });
            card.Add(shape);

            var compact = new Slider("Форма: рваная ↔ круглая", 0f, 1f)
                { value = (float)recipe.Compactness, showInputField = true };
            compact.RegisterValueChangedCallback(change =>
            {
                recipe.Compactness = change.newValue;
                Changed();
            });
            card.Add(compact);

            var clump = new Slider("Биомы: россыпью ↔ областями", 0f, 1f)
                { value = (float)recipe.Clumping, showInputField = true };
            clump.RegisterValueChangedCallback(change =>
            {
                recipe.Clumping = change.newValue;
                Changed();
            });
            card.Add(clump);

            var natural = new Slider("Соседство: любое ↔ природное", 0f, 1f)
                { value = (float)recipe.Naturalness, showInputField = true };
            natural.RegisterValueChangedCallback(change =>
            {
                recipe.Naturalness = change.newValue;
                Changed();
            });
            card.Add(natural);

            var toxicity = new MinMaxSlider("Токсичность, %", recipe.ToxicityMin, recipe.ToxicityMax, 0,
                Tax.DeadToxicityPct);
            var toxicityValue = Text(card, "", "generator-hint");
            toxicity.RegisterValueChangedCallback(change =>
            {
                recipe.ToxicityMin = Mathf.RoundToInt(change.newValue.x);
                recipe.ToxicityMax = Mathf.RoundToInt(change.newValue.y);
                toxicityValue.text = "Токсичность гексов: " + recipe.ToxicityMin + "–" + recipe.ToxicityMax + "%";
                Changed();
            });
            card.Add(toxicity);
            toxicityValue.text = "Токсичность гексов: " + recipe.ToxicityMin + "–" + recipe.ToxicityMax + "%";
            card.Add(toxicityValue);

            var buildings = new Slider("Уже построено, доля гексов", 0f, 1f)
                { value = (float)recipe.BuildingChance, showInputField = true };
            buildings.RegisterValueChangedCallback(change =>
            {
                recipe.BuildingChance = change.newValue;
                Changed();
            });
            card.Add(buildings);

            var buildable = new Toggle("Гарантировать рудник, лес и ферму") { value = recipe.RequireBuildable };
            buildable.RegisterValueChangedCallback(change =>
            {
                recipe.RequireBuildable = change.newValue;
                Changed();
            });
            // A fair start already guarantees them.
            if (recipe.Kind != IslandKind.Player) card.Add(buildable);

            Text(card, "Биомы", "generator-subtitle");
            var grid = Add(card, "generator-biomes");
            var amounts = new List<IntegerField>();
            foreach (var biome in Biomes.All)
            {
                var row = Add(grid, "generator-biome");
                var swatch = Add(row, "generator-swatch");
                swatch.style.backgroundColor = Props.Hex(biome.Color);
                var amount = new IntegerField(biome.Label) { value = recipe.Biomes[(int)biome.Id] };
                amount.AddToClassList("generator-amount");
                var id = biome.Id;
                amount.RegisterValueChangedCallback(change =>
                {
                    recipe.Biomes[(int)id] = Mathf.Max(0, change.newValue);
                    UpdateSizeNote();
                    Changed();
                });
                row.Add(amount);
                amounts.Add(amount);
            }

            var tools = Add(card, "generator-row");
            Button("Как в игре", tools, () => SetAmounts(IslandRecipe.DefaultWeights()));
            Button("Обнулить", tools, () => SetAmounts(new int[Biomes.All.Count]));
            Button("Копия", tools, () =>
            {
                var copy = recipe.Clone();
                copy.Name = recipe.Name + " (копия)";
                _spec.Recipes.Insert(index + 1, copy);
                RebuildRecipes();
                Changed();
            });
            Button("Удалить тип", tools, () =>
            {
                _spec.Recipes.Remove(recipe);
                RebuildRecipes();
                Changed();
            }).AddToClassList("danger");

            void SetAmounts(int[] values)
            {
                recipe.Biomes = (int[])values.Clone();
                for (var biome = 0; biome < amounts.Count; biome += 1)
                    amounts[biome].SetValueWithoutNotify(recipe.Biomes[biome]);

                UpdateSizeNote();
                Changed();
            }

            void UpdateSizeNote()
            {
                var isCount = recipe.Mode == BiomeAmountMode.Count;
                var isByTier = recipe.Kind == IslandKind.Enemy && recipe.Enemy.SizeByTier && !isCount;
                size.SetEnabled(!isCount && !isByTier);
                var sum = recipe.Biomes.Where(value => value > 0).Sum();
                sizeNote.text = isCount
                    ? "Размер = сумма чисел биомов: " + recipe.IslandSize + (sum > IslandRecipe.MaxSize
                        ? " (обрезано до " + IslandRecipe.MaxSize + ")"
                        : "")
                    : (isByTier ? "Размер выпадает по сложности, не больше " + CleanupLevel.MaxEnemyHexes + ". " : "") +
                      "Числа биомов — веса: остров делится между биомами пропорционально";
            }

            mode.RegisterValueChangedCallback(change =>
            {
                recipe.Mode = mode.index == 1 ? BiomeAmountMode.Count : BiomeAmountMode.Share;
                UpdateSizeNote();
                Changed();
            });
            UpdateSizeNote();
        }

        /* ---------- files ---------- */

        private void Save()
        {
            try
            {
                var path = IslandSetFile.Save(_fileName, _spec, _islands);
#if UNITY_EDITOR
                AssetDatabase.Refresh();
#endif
                SetStatus("Сохранено: " + path.Replace(Path.DirectorySeparatorChar, '/'), false);
                RefreshFiles();
            }
            catch (Exception exception)
            {
                SetStatus("Не удалось сохранить: " + exception.Message, true);
            }
        }

        private void Open(string name)
        {
            if (string.IsNullOrEmpty(name)) return;

            try
            {
                IslandSetFile.Load(name, out var spec, out var _);
                _spec.Seed = spec.Seed;
                _spec.Recipes.Clear();
                _spec.Recipes.AddRange(spec.Recipes);
                _fileName = name;
                _framed = Vector2.zero;
                // The panel is rebuilt so every field shows the opened settings.
                BuildPanel();
                Rebuild();
                SetStatus("Открыт набор «" + name + "»", false);
            }
            catch (Exception exception)
            {
                SetStatus("Не удалось открыть: " + exception.Message, true);
            }
        }

        private void RefreshFiles()
        {
            var names = IslandSetFile.List();
            _files.choices = names;
            _files.SetValueWithoutNotify(names.Contains(_fileName) ? _fileName : names.FirstOrDefault() ?? "");
        }

        /* ---------- helpers ---------- */

        private static VisualElement Section(VisualElement parent, string title)
        {
            var section = Add(parent, "generator-section");
            Text(section, title, "generator-subtitle");

            return section;
        }

        private static VisualElement Add(VisualElement parent, string className)
        {
            var element = new VisualElement();
            element.AddToClassList(className);
            parent.Add(element);

            return element;
        }

        private static Label Text(VisualElement parent, string text, string className)
        {
            var label = new Label(text);
            label.AddToClassList(className);
            parent.Add(label);

            return label;
        }

        private static Button Button(string text, VisualElement parent, Action run)
        {
            var button = new Button(run) { text = text };
            button.AddToClassList("generator-button");
            parent.Add(button);

            return button;
        }
    }
}