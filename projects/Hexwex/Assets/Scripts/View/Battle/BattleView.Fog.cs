using System;
using Hexwex.Core.Battle.Sim;
using UnityEngine;
using UnityEngine.Rendering;

namespace Hexwex.View.Battle
{
    public partial class BattleView
    {
        private const int FogSegments = 144;

        /// <summary>
        ///     The sheets lie one over another, so an island sinks into the fog by
        ///     degrees. The lowest runs under the hex tops and creeps into the clearing
        ///     as a mist; the highest lies over the roofs and starts a little way in.
        /// </summary>
        private static readonly FogSheet[] FogSheets =
        {
            new(0.08f, -340f, 380f, 0.92f),
            new(1.0f, -90f, 620f, 0.55f),
            new(2.2f, 70f, (float)CleanupFog.Depth, 0.72f)
        };

        /// <summary>Where the rings of a sheet lie, from the edge of the clearing outward.</summary>
        private static readonly float[] FogRings =
        {
            -340f, -210f, -90f, 70f, 220f, 380f, 620f, (float)CleanupFog.Depth, (float)CleanupFog.Depth + 420f, 16000f
        };

        private static Material _fogMaterial;

        private static Material FogMaterial
        {
            get
            {
                if (_fogMaterial == null)
                {
                    var shader = Resources.Load<Shader>("Shaders/HexwexFog");
                    _fogMaterial = shader != null ? new Material(shader) { name = "M_Fog" } : null;
                }

                return _fogMaterial;
            }
        }

        /// <summary>
        ///     The fog round the clearing. It follows the edge the sim keeps, so what
        ///     looks like fog is fog: whoever is under it is hidden. Past the depth at
        ///     which an island leaves the battle every sheet is solid.
        /// </summary>
        private void BuildFog()
        {
            if (FogMaterial == null)
            {
                Debug.LogWarning("Hexwex: the fog shader is missing from Resources/Shaders; the fog is not drawn.");

                return;
            }

            var root = new GameObject("Fog");
            root.transform.SetParent(transform, false);

            for (var index = 0; index < FogSheets.Length; index += 1)
            {
                var sheet = new GameObject("Sheet " + index);
                sheet.transform.SetParent(root.transform, false);
                sheet.AddComponent<MeshFilter>().sharedMesh = FogMesh(FogSheets[index], index);
                var sheetRenderer = sheet.AddComponent<MeshRenderer>();
                sheetRenderer.sharedMaterial = FogMaterial;
                sheetRenderer.shadowCastingMode = ShadowCastingMode.Off;
                sheetRenderer.receiveShadows = false;
                // The higher sheet is drawn over the lower one.
                sheetRenderer.sortingOrder = index;
            }
        }

        private Mesh FogMesh(FogSheet sheet, int index)
        {
            var fog = _sim.Fog;
            var across = FogRings.Length;
            var vertices = new Vector3[(FogSegments + 1) * across];
            var colors = new Color[vertices.Length];
            var sheets = new Vector2[vertices.Length];
            var triangles = new int[FogSegments * (across - 1) * 6];

            for (var segment = 0; segment <= FogSegments; segment += 1)
            {
                var angle = segment % FogSegments * Math.PI * 2 / FogSegments;
                var edge = fog.EdgeAt(angle);

                for (var ring = 0; ring < across; ring += 1)
                {
                    var depth = FogRings[ring];
                    var reach = edge + depth;
                    var vertex = segment * across + ring;
                    vertices[vertex] = ToWorld(fog.CenterX + Math.Cos(angle) * reach,
                        fog.CenterY + Math.Sin(angle) * reach, sheet.Height);

                    var thick = Mathf.SmoothStep(0f, 1f, Mathf.InverseLerp(sheet.From, sheet.To, depth)) *
                                sheet.Thickness;
                    // Beyond the way out nothing shows through.
                    var solid = Mathf.InverseLerp((float)CleanupFog.Depth, (float)CleanupFog.Depth + 420f, depth);
                    colors[vertex] = new Color(1f, 1f, 1f, Mathf.Lerp(thick, 1f, solid));
                    sheets[vertex] = new Vector2(index, 0f);
                }
            }

            var next = 0;
            for (var segment = 0; segment < FogSegments; segment += 1)
            for (var ring = 0; ring < across - 1; ring += 1)
            {
                var a = segment * across + ring;
                var b = a + across;
                triangles[next++] = a;
                triangles[next++] = a + 1;
                triangles[next++] = b;
                triangles[next++] = b;
                triangles[next++] = a + 1;
                triangles[next++] = b + 1;
            }

            var mesh = new Mesh { name = "Fog sheet " + index };
            mesh.vertices = vertices;
            mesh.colors = colors;
            mesh.uv = sheets;
            mesh.triangles = triangles;
            mesh.RecalculateBounds();

            return mesh;
        }
        /* ---------- the fog ---------- */

        /// <summary>
        ///     One sheet of the fog: a flat ring round the clearing at its own height.
        ///     It thickens from <see cref="From" /> to <see cref="To" />, measured in the
        ///     sim's units from the edge of the clearing outward, up to <see cref="Thickness" />.
        /// </summary>
        private readonly struct FogSheet
        {
            public readonly float Height;
            public readonly float From;
            public readonly float To;
            public readonly float Thickness;

            public FogSheet(float height, float from, float to, float thickness)
            {
                Height = height;
                From = from;
                To = to;
                Thickness = thickness;
            }
        }
    }
}