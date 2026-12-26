using System;
using System.Collections.Generic;
using Hexwex.Core.Battle.Sim;
using Hexwex.Core.Common;
using Hexwex.View.Island;
using UnityEngine;
using UnityEngine.Serialization;

namespace Hexwex.View.Battle
{
    /// <summary>
    ///     Draws the level of the clear phase in 3D. It stands where the prototype's
    ///     <c>cleanup-canvas.tsx</c> and <c>cleanup-render.ts</c> stood: it only reads
    ///     the sim and never changes it. The prototype draws the battle flat, from
    ///     above; here the islands are slabs of hexes over the sea of clouds, and the
    ///     sim's plane lies on the ground: its x is world x, its y is world -z, and
    ///     one hex radius is one world unit.
    ///     Units and buildings are placeholders made of primitives, as on the island.
    /// </summary>
    [Serializable]
    public sealed partial class BattleView : MonoBehaviour
    {
        /// <summary>World units per unit of the sim's plane.</summary>
        public const float Scale = 1f / (float)HexMath.HexSize;

        /// <summary>Every hex stands this tall in battle, so a unit never sinks into a mountain.</summary>
        private const float HexHeight = 0.3f;

        private const float HexInset = 0.96f;
        private const float FlyHeight = 1.1f;
        private const float ShotHeight = 0.6f;

        /// <summary>Colors are refreshed this often, in ticks, for what changes slowly: poison, husks.</summary>
        private const int RepaintTicks = 15;

        /// <summary>The level never shows more effects than this at once.</summary>
        private const int MaxEffects = 60;

        /// <summary>A figure looks at its target for this many ticks after a strike.</summary>
        private const int FaceTargetTicks = 20;

        /// <summary>A blow or a shot plays over this many ticks.</summary>
        private const float StrikeTicks = 10f;

        private const float FallSeconds = 0.7f;
        private const float TurnDegreesPerSecond = 540f;

        private static readonly Color RootColor = new(0.27f, 0.23f, 0.21f);
        private static readonly Color ToxicColor = new(0.52f, 0.2f, 0.62f);
        private static readonly Color HuskColor = new(0.55f, 0.55f, 0.52f);

        /// <summary>The top of a hex that breaks up: the event does not say what grew on it.</summary>
        private static readonly Color CrumbleColor = new(0.42f, 0.47f, 0.3f);

        private static readonly Color EnemyColor = new(0.72f, 0.2f, 0.18f);

        /// <summary>The player's army wears one strong colour, so it reads against any biome.</summary>
        private static readonly Color ArmyColor = new(0.2f, 0.4f, 0.95f);

        private static readonly Color TargetColor = new(1f, 0.25f, 0.2f);

        private static readonly Dictionary<string, GameObject> UnitPrefabs = new();

        [FormerlySerializedAs("_surfaceMaterial")] [SerializeField]
        private Material surfaceMaterial;

        private readonly List<Effect> _effects = new();

        private readonly List<Effect> _fallen = new();
        private readonly List<int> _gone = new();

        private readonly List<IslandVisual> _islands = new();
        private readonly HashSet<int> _seen = new();
        private readonly List<Transform> _shots = new();
        private readonly Dictionary<int, UnitVisual> _units = new();
        private DebrisField _debris;
        private int _lastRepaintTick;
        private Color _playerColor = Color.white;

        private CleanupSim _sim;
        private int _targetHex = -1;
        private int _targetIsland = -1;

        public Material SurfaceMaterial
        {
            get => surfaceMaterial;
            set => surfaceMaterial = value;
        }

        /// <summary>A point of the sim's plane in the world.</summary>
        public static Vector3 ToWorld(double x, double y, float height = 0f)
        {
            return new Vector3((float)x * Scale, height, (float)-y * Scale);
        }

        /// <summary>The centre of the player's island, for the camera to follow.</summary>
        public Vector3 PlayerCenter(float alpha)
        {
            var player = _sim != null ? _sim.PlayerIsland : null;
            if (player == null) return Vector3.zero;

            var x = Mathf.Lerp((float)player.Px, (float)player.Body.X, alpha) + player.Body.CenterX;
            var y = Mathf.Lerp((float)player.Py, (float)player.Body.Y, alpha) + player.Body.CenterY;

            return transform.position + ToWorld(x, y, HexHeight);
        }

        public void Bind(CleanupSim sim, Color playerColor)
        {
            Clear();
            _sim = sim;
            _playerColor = playerColor;
            _lastRepaintTick = 0;

            foreach (var island in sim.Islands)
            {
                var root = new GameObject("Island " + island.Id);
                root.transform.SetParent(transform, false);
                _islands.Add(new IslandVisual { Root = root.transform });
            }

            BuildFog();
            _debris = new DebrisField(transform, surfaceMaterial);
        }

        public void Clear()
        {
            for (var index = transform.childCount - 1; index >= 0; index -= 1)
                Destroy(transform.GetChild(index).gameObject);

            _islands.Clear();
            _units.Clear();
            _shots.Clear();
            _effects.Clear();
            _fallen.Clear();
            _debris = null;

            _targetIsland = -1;
            _targetHex = -1;
        }

        /// <summary>The hex under a ray. Returns <c>false</c> when the ray hits no island.</summary>
        public bool Pick(Ray ray, out int island, out int hex)
        {
            island = -1;
            hex = -1;
            if (!Physics.Raycast(ray, out var hit, 2000f)) return false;

            var handle = hit.collider.GetComponent<BattleHexHandle>();
            if (handle == null) return false;

            island = handle.Island;
            hex = handle.Hex;

            return true;
        }

        /// <summary>The hex the armed skill points at, painted as a target. -1 clears it.</summary>
        public void SetTarget(int island, int hex)
        {
            if (island == _targetIsland && hex == _targetHex) return;

            var before = _targetIsland;
            _targetIsland = island;
            _targetHex = hex;
            if (_sim == null) return;

            if (before >= 0 && before < _islands.Count) PaintIsland(_sim.Islands[before], _islands[before]);

            if (island >= 0 && island < _islands.Count) PaintIsland(_sim.Islands[island], _islands[island]);
        }

        /// <summary>
        ///     Shows the sim between its last two ticks. <paramref name="alpha" /> is how
        ///     far the frame is from the previous tick to the current one.
        /// </summary>
        public void Draw(float alpha, Camera viewCamera)
        {
            if (_sim == null) return;

            var repaint = _sim.Tick - _lastRepaintTick >= RepaintTicks;
            if (repaint) _lastRepaintTick = _sim.Tick;

            for (var index = 0; index < _sim.Islands.Count; index += 1)
                DrawIsland(_sim.Islands[index], _islands[index], alpha, repaint);

            DrawUnits(alpha, viewCamera);
            DrawShots(alpha);
            DrawEffects();
            _debris?.Step(Time.unscaledDeltaTime);
            DrawFallen();
        }

        private sealed class IslandVisual
        {
            public readonly List<MeshRenderer> Tops = new();
            public int Razed = -1;
            public Transform Root;
            public int Shape = -1;
            public IslandState State;
        }

        private sealed class Effect
        {
            public bool IsFalling;
            public Transform Root;
            public float Seconds;
            public float Size;
            public float StartAt;
        }

        private sealed class UnitVisual
        {
            /// <summary>The health bar: a dark back with <see cref="BarFill" /> in front of it. It faces the camera.</summary>
            public Transform Bar;

            public Transform BarFill;
            public float BarWidth;
            public float Height;

            /// <summary>The modelled figure, turned to face where the unit goes or strikes. <c>null</c> for a placeholder.</summary>
            public Transform Model;

            public FigurePose Pose;
            public Transform Root;
            public float Yaw;
        }
    }
}