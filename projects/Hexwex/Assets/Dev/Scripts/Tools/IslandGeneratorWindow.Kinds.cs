using System;
using System.Collections.Generic;
using System.Linq;
using Hexwex.Core.Battle;
using Hexwex.Core.Battle.Level;
using Hexwex.Core.Island.Forge;
using Hexwex.View.Cameras;
using Hexwex.View.Island;
using UnityEngine;
using UnityEngine.InputSystem;
using UnityEngine.UIElements;

namespace Hexwex.Dev.Tools
{
    /// <summary>What the generator shows only for a player's or an enemy's island.</summary>
    public sealed partial class IslandGeneratorWindow
    {
        /// <summary>A handpicked garrison may hold this many of one monster.</summary>
        private const int MaxOfMonster = 20;

        private const int MaxStructures = 10;

        // The labels below are in the order of their enums.
        private static readonly List<string> KindLabels = new() { "Обычный", "Игрок", "Враг" };
        private static readonly List<string> ShapeLabels = new()
            { "Свободная", "Вытянутая", "Полумесяц", "Полуострова", "Перешеек" };
        private static readonly List<string> BehaviorLabels = new()
            { "По тиру", "Дрейфует", "Плывёт" };

        private bool _isPicking;
        private Button _pick;
        private Button _pickAuto;
        private VisualElement _pickRow;

        private static IslandRecipe NewPlayerRecipe()
        {
            return new IslandRecipe
                { Name = "Игрок", Kind = IslandKind.Player, Count = 2, Size = 30, Naturalness = 0.8 };
        }

        private static IslandRecipe NewEnemyRecipe(int tier)
        {
            return new IslandRecipe
            {
                Name = "Враг", Kind = IslandKind.Enemy, Count = 2, Size = 12, Naturalness = 0.8,
                RequireBuildable = false, ToxicityMin = 10, ToxicityMax = 40, Enemy = { Tier = tier }
            };
        }

        /// <summary>The name over an island. The monsters are too small to count from afar, so an enemy's says how many there are.</summary>
        private static string TagText(ForgedIsland island)
        {
            return island.Kind == IslandKind.Enemy
                ? island.Name + " · тир " + island.Tier + " · монстров " + island.Garrison.Count
                : island.Name;
        }

        /// <summary>Where the camera has to aim for a point to show in the middle of what the panel leaves free.</summary>
        private Vector3 BesidePanel(Vector3 point, CameraRig.Orbit orbit)
        {
            if (worldCamera == null || _root == null || _panel == null) return point;

            var width = _root.resolvedStyle.width;
            var covered = _panel.resolvedStyle.width + _panel.resolvedStyle.left;
            // Nothing is laid out in the first frame yet.
            var share = width > 0f && covered > 0f ? Mathf.Clamp(covered / width, 0f, 0.6f) : 0.25f;
            var halfWidth = Mathf.Tan(worldCamera.fieldOfView * 0.5f * Mathf.Deg2Rad) * worldCamera.aspect * orbit.Distance;

            return point + Quaternion.Euler(0f, orbit.Yaw, 0f) * Vector3.left * (halfWidth * share);
        }

        private static Vector3 Centre(ForgedIsland island)
        {
            var sum = island.Hexes.Aggregate(Vector3.zero, (total, hex) => total + HexMeshes.WorldPosition(hex.Q, hex.R));

            return sum / Mathf.Max(1, island.Hexes.Count);
        }

        private static string KindClass(IslandKind kind)
        {
            return "kind-" + kind.ToString().ToLowerInvariant();
        }

        /* ---------- the panel ---------- */

        private void PlayerFields(VisualElement card, IslandRecipe recipe)
        {
            Text(card, "Старт игрока", "generator-subtitle");
            var fair = new SliderInt("Рудник, лес, ферма у твердыни", 0, FairStart.MaxPerGroup)
                { value = recipe.FairStart, showInputField = true };
            fair.RegisterValueChangedCallback(change =>
            {
                recipe.FairStart = Mathf.Clamp(change.newValue, 0, FairStart.MaxPerGroup);
                Changed();
            });
            card.Add(fair);
            Text(card, "Не меньше стольких гексов каждого вида в " + FairStart.Radius +
                       " шагах от предложенного места твердыни. 0 — как выпадет.", "generator-hint");
        }

        private void EnemyFields(VisualElement card, IslandRecipe recipe, Action sizeChanged)
        {
            var enemy = recipe.Enemy;
            Text(card, "Враг", "generator-subtitle");

            var tier = new SliderInt("Сложность (тир)", 1, CleanupLevel.MaxTier)
                { value = enemy.Tier, showInputField = true };
            card.Add(tier);

            var size = new Toggle("Размер по сложности") { value = enemy.SizeByTier };
            size.RegisterValueChangedCallback(change =>
            {
                enemy.SizeByTier = change.newValue;
                sizeChanged();
                Changed();
            });
            card.Add(size);

            var behavior = new DropdownField("Поведение", BehaviorLabels, (int)enemy.Behavior);
            behavior.RegisterValueChangedCallback(_ =>
            {
                enemy.Behavior = (EnemyBehaviorMode)behavior.index;
                Changed();
            });
            card.Add(behavior);

            Structures("Гнёзда", enemy.Nests, value => enemy.Nests = value);
            Structures("Башни", enemy.Towers, value => enemy.Towers = value);
            Text(card, "Гнёзда и башни пока есть только в генераторе и файле: бой их не знает.", "generator-hint");

            var byTier = new Toggle("Гарнизон по сложности") { value = enemy.GarrisonByTier };
            card.Add(byTier);
            var hint = Text(card, "", "generator-hint");
            var grid = Add(card, "generator-biomes");
            foreach (var monster in EnemyRules.Monsters)
            {
                var row = Add(grid, "generator-biome");
                var key = monster.Key;
                var amount = new IntegerField(monster.Label)
                    { value = enemy.Garrison.TryGetValue(key, out var count) ? count : 0 };
                amount.AddToClassList("generator-amount");
                amount.RegisterValueChangedCallback(change =>
                {
                    var value = Mathf.Clamp(change.newValue, 0, MaxOfMonster);
                    amount.SetValueWithoutNotify(value);
                    enemy.Garrison[key] = value;
                    ShowGarrison();
                    Changed();
                });
                row.Add(amount);
            }

            byTier.RegisterValueChangedCallback(change =>
            {
                enemy.GarrisonByTier = change.newValue;
                ShowGarrison();
                Changed();
            });
            tier.RegisterValueChangedCallback(change =>
            {
                enemy.Tier = EnemyRules.ClampTier(change.newValue);
                ShowGarrison();
                sizeChanged();
                Changed();
            });
            ShowGarrison();

            void ShowGarrison()
            {
                grid.style.display = enemy.GarrisonByTier ? DisplayStyle.None : DisplayStyle.Flex;
                var total = enemy.Garrison.Values.Sum();
                hint.text = enemy.GarrisonByTier
                    ? "Кто может выпасть: " + string.Join(", ",
                        CleanupLevel.RaidPool(enemy.Tier).Select(key => Units.GetEnemy(key).Label))
                    : "Всего монстров: " + total + (total > CleanupLevel.MaxGarrison
                        ? " — в игре не бывает больше " + CleanupLevel.MaxGarrison
                        : "");
            }

            void Structures(string label, int value, Action<int> set)
            {
                var field = new SliderInt(label, 0, MaxStructures) { value = value, showInputField = true };
                field.RegisterValueChangedCallback(change =>
                {
                    set(Mathf.Clamp(change.newValue, 0, MaxStructures));
                    Changed();
                });
                card.Add(field);
            }
        }

        /// <summary>What the panel says about the selected island beyond its land.</summary>
        private static string KindDetails(ForgedIsland island)
        {
            switch (island.Kind)
            {
                case IslandKind.Player:
                    var close = FairStart.Count(island.Hexes, island.StrongholdHexId);

                    return "\nТвердыня: " + island.StrongholdHexId + " · рядом рудник " + close[0] + ", лес " +
                           close[1] + ", ферма " + close[2];

                case IslandKind.Enemy:
                    var garrison = island.Garrison.GroupBy(key => key)
                        .Select(group => Units.GetEnemy(group.Key).Label + " " + group.Count());
                    var nests = island.Structures.Count(structure => structure.Kind == EnemyStructureKind.Nest);

                    return "\nТир " + island.Tier + " · " +
                           (island.Behavior == IslandBehavior.Approach ? "плывёт к игроку" : "дрейфует") +
                           " · гнёзд " + nests + ", башен " + (island.Structures.Count - nests) + "\nГарнизон " +
                           island.Garrison.Count + ": " + string.Join(", ", garrison);

                default:
                    return "";
            }
        }

        /* ---------- picking the stronghold's hex ---------- */

        private void BuildPickRow()
        {
            _isPicking = false;
            _pickRow = Add(_panel, "generator-row");
            _pickRow.AddToClassList("generator-pick");
            _pick = Button("", _pickRow, () =>
            {
                _isPicking = !_isPicking;
                ShowPickRow();
            });
            _pickAuto = Button("Место по умолчанию", _pickRow, () =>
            {
                if (SelectedRecipe() is { } recipe) recipe.StrongholdPicks.Remove(_islands[_selected].Seed);

                _isPicking = false;
                Rebuild();
            });
        }

        private void ShowPickRow()
        {
            if (_pickRow == null) return;

            var recipe = SelectedRecipe();
            var isPlayer = recipe != null && _islands[_selected].Kind == IslandKind.Player;
            _isPicking &= isPlayer;
            _pickRow.style.display = isPlayer ? DisplayStyle.Flex : DisplayStyle.None;
            if (!isPlayer) return;

            _pick.text = _isPicking ? "Щёлкните гекс острова…" : "Выбрать место твердыни";
            _pick.EnableInClassList("armed", _isPicking);
            _pickAuto.SetEnabled(recipe.StrongholdPicks.ContainsKey(_islands[_selected].Seed));
        }

        /// <summary>The recipe the selected island grew from. The islands come out in the order of the recipes.</summary>
        private IslandRecipe SelectedRecipe()
        {
            if (_selected < 0 || _selected >= _islands.Count) return null;

            var passed = 0;
            foreach (var recipe in _spec.Recipes)
            {
                passed += Mathf.Max(0, recipe.Count);
                if (_selected < passed) return recipe;
            }

            return null;
        }

        /// <summary>A click on a hex selects its island, or puts the stronghold there while one is being picked.</summary>
        private void ClickHexes(Vector2 pointer, Vector2 panelPoint)
        {
            if (worldCamera == null || Mouse.current == null || !Mouse.current.leftButton.wasPressedThisFrame) return;

            // The empty root fills the screen; anything else under the pointer is a control.
            var over = _root.panel.Pick(panelPoint);
            if (over != null && over != _root && _root.Contains(over)) return;

            if (!Physics.Raycast(worldCamera.ScreenPointToRay(pointer), out var hit, 1000f)) return;

            var handle = hit.collider.GetComponent<HexHandle>();
            var view = hit.collider.GetComponentInParent<IslandView>();
            var index = _views.IndexOf(view);
            if (handle == null || index < 0) return;

            if (_isPicking && index == _selected && SelectedRecipe() is { } recipe)
            {
                recipe.StrongholdPicks[_islands[index].Seed] = handle.HexId;
                _isPicking = false;
                Rebuild();

                return;
            }

            _selected = index;
            ShowDetails();
        }
    }
}
