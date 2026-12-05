using System.Collections.Generic;
using Hexwex.Core.Model;
using UnityEngine;

namespace Hexwex.View.Island
{
    /// <summary>
    ///     The models of what stands on a hex: the scenery of each biome, the eight
    ///     buildings and the stronghold. Each comes from a prefab of
    ///     <c>Resources/Scenery</c> or <c>Resources/Buildings</c> when it is there, and
    ///     is put together from primitives when it is not. The prototype draws a 2D
    ///     sprite per building; a modelled prefab at
    ///     <c>Resources/Buildings/&lt;art name&gt;</c> replaces the placeholder of the same
    ///     name without a code change.
    /// </summary>
    public static partial class Props
    {
        /// <summary>The corner radius of the area a hex's pieces may stand in.</summary>
        private const float FillRadius = 0.86f;

        private static readonly int BaseColorId = Shader.PropertyToID("_BaseColor");
        private static readonly MaterialPropertyBlock Block = new();

        private static readonly Dictionary<string, GameObject> SceneryPrefabs = new();

        private static Mesh _cube;
        private static Mesh _sphere;
        private static Mesh _cylinder;
        private static Material _ground;

        /// <summary>The plain material of the scenery being built, for what a piece throws off: smoke, ash.</summary>
        private static Material _sceneryMaterial;

        private static bool _groundLooked;

        private static readonly int GroundId = Shader.PropertyToID("_Ground");

        /// <summary>
        ///     The material of the land itself: the tops and sides of the hexes and the
        ///     rock under them. It takes a colour per renderer like the plain material,
        ///     and draws turf, soil and rock out of it. <c>null</c> when its shader is
        ///     missing; the caller then uses the plain material.
        /// </summary>
        public static Material Ground
        {
            get
            {
                if (!_groundLooked)
                {
                    _groundLooked = true;
                    var shader = Resources.Load<Shader>("Shaders/HexwexGround");
                    _ground = shader != null ? new Material(shader) { name = "M_Ground" } : null;
                }

                return _ground;
            }
        }

        public static Mesh Cube => _cube != null ? _cube : _cube = PrimitiveMesh(PrimitiveType.Cube);

        public static Mesh Sphere => _sphere != null ? _sphere : _sphere = PrimitiveMesh(PrimitiveType.Sphere);

        public static Mesh Cylinder =>
            _cylinder != null ? _cylinder : _cylinder = PrimitiveMesh(PrimitiveType.Cylinder);

        public static Color Hex(string rgb)
        {
            return ColorUtility.TryParseHtmlString(rgb, out var color) ? color : Color.magenta;
        }

        /// <summary>
        ///     The kind of ground the land shader draws on a biome's hexes: 0 turf, 1 sand,
        ///     2 snow, 3 bare rock, 4 mud, 5 forest floor, 6 sunbaked earth, 7 ash.
        /// </summary>
        public static float GroundKind(BiomeId biome)
        {
            switch (biome)
            {
                case BiomeId.Desert: return 1f;
                case BiomeId.PolarDesert: return 2f;
                case BiomeId.Mountains:
                case BiomeId.Cliffs:
                case BiomeId.Crater: return 3f;
                case BiomeId.Swamp: return 4f;
                case BiomeId.Taiga:
                case BiomeId.Forrest:
                case BiomeId.Rainforest: return 5f;
                case BiomeId.Badlands: return 6f;
                case BiomeId.Volcano: return 7f;
                default: return 0f;
            }
        }

        /// <summary>Paints the top of a hex: its colour and its kind of ground.</summary>
        public static void PaintGround(Renderer renderer, Color color, BiomeId biome, int materialIndex = 0)
        {
            renderer.GetPropertyBlock(Block, materialIndex);
            Block.SetColor(BaseColorId, color);
            Block.SetFloat(GroundId, GroundKind(biome));
            renderer.SetPropertyBlock(Block, materialIndex);
        }

        public static void Paint(Renderer renderer, Color color, int materialIndex = 0)
        {
            renderer.GetPropertyBlock(Block, materialIndex);
            Block.SetColor(BaseColorId, color);
            renderer.SetPropertyBlock(Block, materialIndex);
        }

        /// <summary>How tall the hex of a biome stands, in hex radii.</summary>
        public static float BiomeHeight(BiomeId biome)
        {
            switch (biome)
            {
                case BiomeId.Mountains: return 0.8f;
                case BiomeId.Volcano: return 0.7f;
                case BiomeId.Cliffs: return 0.65f;
                case BiomeId.Hills: return 0.5f;
                case BiomeId.Taiga: return 0.42f;
                case BiomeId.Rainforest: return 0.4f;
                case BiomeId.Forrest: return 0.4f;
                case BiomeId.Tundra: return 0.36f;
                case BiomeId.PolarDesert: return 0.36f;
                case BiomeId.Grassland: return 0.34f;
                case BiomeId.Savanna: return 0.32f;
                case BiomeId.Plains: return 0.3f;
                case BiomeId.Badlands: return 0.3f;
                case BiomeId.Desert: return 0.28f;
                case BiomeId.Crater: return 0.22f;
                default: return 0.2f;
            }
        }
    }
}