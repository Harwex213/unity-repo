using System;
using System.Collections.Generic;
using Hexwex.Core.Catalog;
using Hexwex.Core.Common;
using Hexwex.Core.Economy;
using Hexwex.Core.Island;
using Hexwex.Core.Model;
using UnityEngine;

namespace Hexwex.View.Island
{
    /// <summary>
    ///     Draws one player's island in 3D. It stands where the prototype's
    ///     <c>island-canvas.tsx</c> stood: it only reads the island and never changes
    ///     it. <see cref="Render" /> is called after every change of the session, and
    ///     rebuilds only the hexes whose look has changed.
    /// </summary>
    public sealed class IslandView : MonoBehaviour
    {
        /// <summary>The gap between two hexes, as a share of the hex radius.</summary>
        private const float HexInset = 0.96f;

        private static readonly Color RootColor = new(0.27f, 0.23f, 0.21f);
        private static readonly Color DeadColor = new(0.2f, 0.17f, 0.22f);
        private static readonly Color ToxicColor = new(0.52f, 0.2f, 0.62f);

        [SerializeField] private Material surfaceMaterial;

        /// <summary>How fast a building goes up: 1 is the full show of <see cref="BuildAnimation.Seconds" />, 2 is twice as quick.</summary>
        [SerializeField] private float buildSpeed = 1f;

        private readonly List<BuildAnimation> _builds = new();

        private readonly Dictionary<string, HexVisual> _visuals = new();
        private DebrisField _debris;

        public float BuildSpeed
        {
            get => buildSpeed;
            set => buildSpeed = Mathf.Max(0f, value);
        }

        public Material SurfaceMaterial
        {
            get => surfaceMaterial;
            set => surfaceMaterial = value;
        }

        /// <summary>The buildings going up are raised a little further every frame.</summary>
        private void Update()
        {
            for (var index = _builds.Count - 1; index >= 0; index -= 1)
                if (_builds[index].Step(Time.unscaledDeltaTime * buildSpeed))
                    _builds.RemoveAt(index);

            _debris?.Step(Time.unscaledDeltaTime);
        }

        /// <summary>The point above a hex where a plate with its roll is shown.</summary>
        public bool TryGetPlateAnchor(string hexId, out Vector3 position)
        {
            if (_visuals.TryGetValue(hexId, out var visual))
            {
                position = visual.Root.transform.position + Vector3.up * (visual.Height + 1.0f);

                return true;
            }

            position = default;

            return false;
        }

        public void Render(Player player, Func<HexTile, HexMark> markOf)
        {
            var present = new HashSet<string>();

            foreach (var hex in player.Hexes)
            {
                present.Add(hex.Id);
                if (!_visuals.TryGetValue(hex.Id, out var visual))
                {
                    visual = CreateVisual(hex);
                    _visuals[hex.Id] = visual;
                }

                UpdateContent(player, hex, visual);
                PaintTop(hex, visual, markOf != null ? markOf(hex) : HexMark.None);
            }

            // A hex sacrificed to the soil cleansing has left the island.
            var gone = new List<string>();
            foreach (var hexId in _visuals.Keys)
                if (!present.Contains(hexId))
                    gone.Add(hexId);

            foreach (var hexId in gone)
            {
                Destroy(_visuals[hexId].Root);
                _visuals.Remove(hexId);
            }
        }

        /// <summary>
        ///     The squash-and-stretch pulse of what stands on a hex, as when its die is
        ///     revealed. <paramref name="t" /> runs from 0 to 1; anything outside puts the
        ///     content back at rest.
        /// </summary>
        public void Pulse(string hexId, float t)
        {
            if (!_visuals.TryGetValue(hexId, out var visual) || visual.Content == null) return;

            var pulse = Vector3.one;
            if (t > 0f && t < 1f)
            {
                // Down first, then up past its height, and settling.
                var wave = Mathf.Sin(t * Mathf.PI * 2f) * (1f - t * 0.5f);
                pulse = new Vector3(1f + wave * 0.16f, 1f - wave * 0.3f, 1f + wave * 0.16f);
            }

            visual.Content.transform.localScale = Vector3.Scale(visual.ContentScale, pulse);
        }

        public void Clear()
        {
            _builds.Clear();
            _debris?.Clear();
            foreach (var visual in _visuals.Values) Destroy(visual.Root);

            _visuals.Clear();
        }

        private HexVisual CreateVisual(HexTile hex)
        {
            var height = Props.BiomeHeight(hex.Biome);
            var distance = HexMath.Distance(hex.Q, hex.R, 0, 0);
            var rng = Rng.FromText("root:" + hex.Id);

            var root = new GameObject("Hex " + hex.Id);
            root.transform.SetParent(transform, false);
            root.transform.localPosition = HexMeshes.WorldPosition(hex.Q, hex.R);

            var top = new GameObject("Top");
            top.transform.SetParent(root.transform, false);
            top.transform.localScale = new Vector3(HexInset, height, HexInset);
            var ground = Props.Ground != null ? Props.Ground : surfaceMaterial;
            top.AddComponent<MeshFilter>().sharedMesh = HexMeshes.Tile;
            var topRenderer = top.AddComponent<MeshRenderer>();
            topRenderer.sharedMaterials = new[] { ground, ground };
            top.AddComponent<MeshCollider>().sharedMesh = HexMeshes.Prism;
            top.AddComponent<HexHandle>().HexId = hex.Id;

            // The rock is deepest under the island's centre, so the whole island
            // tapers to a point the way a floating island should.
            var depth = Mathf.Max(0.6f, 3.6f - distance * 0.85f + (float)rng.Next() * 0.9f);
            var rock = new GameObject("Root");
            rock.transform.SetParent(root.transform, false);
            rock.transform.localScale = new Vector3(HexInset, depth, HexInset);
            rock.AddComponent<MeshFilter>().sharedMesh = HexMeshes.Root;
            var rockRenderer = rock.AddComponent<MeshRenderer>();
            rockRenderer.sharedMaterial = ground;
            Props.Paint(rockRenderer, RootColor * (0.85f + (float)rng.Next() * 0.3f));

            return new HexVisual { Root = root, Top = top.transform, TopRenderer = topRenderer, Height = height };
        }

        /// <summary>The scenery of an empty hex, or the model of what stands on it.</summary>
        private void UpdateContent(Player player, HexTile hex, HexVisual visual)
        {
            var kind = StructureHp.KindOn(player, hex);
            var isRuined = StructureHp.IsRuinedStronghold(player, hex);
            var key = kind.HasValue ? kind.Value + (isRuined ? ":ruined" : "") : "scenery:" + hex.Biome;
            if (visual.ContentKey == key)
            {
                MarkWorking(hex, visual);

                return;
            }

            // A building on a hex that showed scenery a moment ago has just been built.
            // A hex drawn for the first time shows what already stands on it.
            var isJustBuilt = kind.HasValue && !isRuined && visual.ContentKey != null &&
                              visual.ContentKey.StartsWith("scenery");
            // A hex that showed a standing building and now shows none, or its ruin, has just lost it.
            var hasJustFallen = visual.ContentKey != null && !visual.ContentKey.StartsWith("scenery") &&
                                !visual.ContentKey.EndsWith(":ruined") && (!kind.HasValue || isRuined);

            if (visual.Content != null) Destroy(visual.Content);

            visual.ContentKey = key;
            visual.Content = kind.HasValue
                ? Props.CreateStructure(kind.Value, surfaceMaterial, visual.Root.transform)
                : Props.CreateScenery(hex, surfaceMaterial, visual.Root.transform);
            visual.Content.transform.localPosition = Vector3.up * visual.Height;
            visual.ContentScale = Vector3.one;

            if (isRuined)
                // Ruins: broken walls and a heap of rubble where the stronghold stood.
                Props.MakeRuin(visual.Content, surfaceMaterial);

            if (hasJustFallen)
            {
                _debris ??= new DebrisField(transform, surfaceMaterial);
                _debris.Collapse(visual.Root.transform.localPosition + Vector3.up * visual.Height,
                    isRuined ? 1.3f : 1f);
            }

            if (isJustBuilt) _builds.Add(new BuildAnimation(visual.Content.transform, surfaceMaterial));

            MarkWorking(hex, visual);
        }

        /// <summary>A building without its workers stands still. The stronghold needs none.</summary>
        private static void MarkWorking(HexTile hex, HexVisual visual)
        {
            var life = visual.Content != null ? visual.Content.GetComponent<BuildingLife>() : null;
            if (life != null) life.IsWorking = Population.IsStaffed(hex);
        }

        private static void PaintTop(HexTile hex, HexVisual visual, HexMark mark)
        {
            var biome = Biomes.Get(hex.Biome);
            var top = Props.Hex(biome.Color);
            var side = Props.Hex(biome.EdgeColor);

            // Toxicity creeps over the hex, and a dead hex loses its colour.
            var toxicity = Mathf.Clamp01(hex.Toxicity / 100f);
            top = Tax.IsDead(hex) ? DeadColor : Color.Lerp(top, ToxicColor, toxicity * 0.75f);
            side = Tax.IsDead(hex) ? DeadColor * 0.7f : Color.Lerp(side, ToxicColor * 0.6f, toxicity * 0.75f);

            switch (mark)
            {
                case HexMark.Hovered:
                    top = Color.Lerp(top, Color.white, 0.28f);
                    break;
                case HexMark.Selected:
                    top = Color.Lerp(top, new Color(1f, 0.92f, 0.45f), 0.5f);
                    break;
                case HexMark.Allowed:
                    top = Color.Lerp(top, new Color(0.55f, 1f, 0.55f), 0.4f);
                    break;
                case HexMark.Sacrifice:
                    top = Color.Lerp(top, new Color(1f, 0.25f, 0.2f), 0.65f);
                    break;
            }

            Props.PaintGround(visual.TopRenderer, top, hex.Biome);
            Props.Paint(visual.TopRenderer, side, 1);
        }

        private sealed class HexVisual
        {
            public GameObject Content;
            public string ContentKey;

            /// <summary>The scale the content rests at: ruins lie flat.</summary>
            public Vector3 ContentScale = Vector3.one;

            public float Height;
            public GameObject Root;
            public Transform Top;
            public MeshRenderer TopRenderer;
        }
    }
}