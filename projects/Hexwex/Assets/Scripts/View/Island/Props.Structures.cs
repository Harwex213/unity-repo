using Hexwex.Core.Catalog;
using Hexwex.Core.Common;
using Hexwex.Core.Island;
using Hexwex.Core.Model;
using UnityEngine;

namespace Hexwex.View.Island
{
    public static partial class Props
    {
        /// <summary>What stands on a hex: a modelled prefab when one exists, or the placeholder.</summary>
        public static GameObject CreateStructure(StructureKind kind, Material material, Transform parent)
        {
            var artName = kind == StructureKind.Stronghold
                ? Stronghold.ArtName
                : Buildings.Get((BuildingId)(int)kind).ArtName;
            var prefab = Resources.Load<GameObject>("Buildings/" + artName);
            if (prefab != null)
            {
                var instance = Object.Instantiate(prefab, parent, false);
                instance.name = "Structure";
                // What turns, flies and smokes on it.
                instance.AddComponent<BuildingLife>().Bind(material);

                return instance;
            }

            var root = new GameObject("Structure");
            root.transform.SetParent(parent, false);
            var t = root.transform;
            var wall = Hex("#d9cdb4");
            var roof = Hex("#a5482f");
            var wood = Hex("#7b5a36");
            var stone = Hex("#8b8d93");

            switch (kind)
            {
                case StructureKind.Stronghold:
                    Box(t, material, new Vector3(0f, 0.18f, 0f), new Vector3(0.9f, 0.36f, 0.9f), stone);
                    Part(t, Cylinder, material, new Vector3(0f, 0.7f, 0f), new Vector3(0.44f, 0.36f, 0.44f),
                        Hex("#a2a4ab"));
                    Part(t, HexMeshes.Cone, material, new Vector3(0f, 1.06f, 0f), new Vector3(0.3f, 0.42f, 0.3f),
                        Hex("#3f66b0"));
                    for (var index = 0; index < 4; index += 1)
                    {
                        var x = index % 2 == 0 ? -0.4f : 0.4f;
                        var z = index < 2 ? -0.4f : 0.4f;
                        Box(t, material, new Vector3(x, 0.42f, z), new Vector3(0.18f, 0.2f, 0.18f), stone);
                    }

                    break;
                case StructureKind.Farm:
                    Box(t, material, new Vector3(0f, 0.02f, 0f), new Vector3(1.1f, 0.04f, 0.9f), Hex("#c9a94a"));
                    House(t, material, new Vector3(-0.25f, 0f, 0.15f), 0.36f, Hex("#b5452f"), wood);
                    Part(t, Cylinder, material, new Vector3(0.32f, 0.2f, -0.2f), new Vector3(0.18f, 0.2f, 0.18f),
                        Hex("#d8d2c2"));
                    break;
                case StructureKind.Mine:
                    Part(t, HexMeshes.Cone, material, Vector3.zero, new Vector3(0.6f, 0.55f, 0.6f), Hex("#5a5c62"));
                    Box(t, material, new Vector3(0f, 0.16f, 0.42f), new Vector3(0.3f, 0.32f, 0.2f), Hex("#2a2420"));
                    Box(t, material, new Vector3(0f, 0.34f, 0.44f), new Vector3(0.4f, 0.06f, 0.24f), wood);
                    break;
                case StructureKind.Sawmill:
                    House(t, material, new Vector3(-0.15f, 0f, 0f), 0.44f, wood, Hex("#9a7648"));
                    for (var index = 0; index < 3; index += 1)
                    {
                        var log = Part(t, Cylinder, material,
                            new Vector3(0.42f, 0.07f + index * 0.02f, -0.2f + index * 0.2f),
                            new Vector3(0.1f, 0.3f, 0.1f), Hex("#a9824f"));
                        log.localRotation = Quaternion.Euler(0f, 0f, 90f);
                    }

                    break;
                case StructureKind.Village:
                    House(t, material, new Vector3(-0.32f, 0f, -0.2f), 0.3f, roof, wall);
                    House(t, material, new Vector3(0.3f, 0f, -0.1f), 0.34f, roof, wall);
                    House(t, material, new Vector3(-0.02f, 0f, 0.36f), 0.28f, roof, wall);
                    break;
                case StructureKind.MasonsGuild:
                    Box(t, material, new Vector3(0f, 0.22f, 0f), new Vector3(0.8f, 0.44f, 0.6f), stone);
                    Box(t, material, new Vector3(0f, 0.5f, 0f), new Vector3(0.9f, 0.12f, 0.7f), Hex("#6f7178"));
                    Part(t, Cylinder, material, new Vector3(-0.3f, 0.3f, 0.36f), new Vector3(0.1f, 0.3f, 0.1f), wall);
                    Part(t, Cylinder, material, new Vector3(0.3f, 0.3f, 0.36f), new Vector3(0.1f, 0.3f, 0.1f), wall);
                    break;
                case StructureKind.Observatory:
                    Part(t, Cylinder, material, new Vector3(0f, 0.3f, 0f), new Vector3(0.5f, 0.3f, 0.5f), wall);
                    Part(t, Sphere, material, new Vector3(0f, 0.6f, 0f), new Vector3(0.5f, 0.5f, 0.5f), Hex("#5c7fb8"));
                    var scope = Part(t, Cylinder, material, new Vector3(0.14f, 0.82f, 0f),
                        new Vector3(0.08f, 0.22f, 0.08f), Hex("#2b2f3a"));
                    scope.localRotation = Quaternion.Euler(0f, 0f, -40f);
                    break;
                case StructureKind.University:
                    Box(t, material, new Vector3(0f, 0.22f, 0f), new Vector3(1f, 0.44f, 0.5f), wall);
                    Box(t, material, new Vector3(0f, 0.5f, 0f), new Vector3(1.06f, 0.12f, 0.56f), Hex("#3f5fa0"));
                    Part(t, Cylinder, material, new Vector3(0f, 0.66f, 0f), new Vector3(0.2f, 0.26f, 0.2f), wall);
                    Part(t, HexMeshes.Cone, material, new Vector3(0f, 0.92f, 0f), new Vector3(0.16f, 0.28f, 0.16f),
                        Hex("#3f5fa0"));
                    break;
                // The buildings of the Ostrov config have no model yet: each one is a simple
                // figure of a shape and colour of its own, on a plinth, so it reads on the island.
                case StructureKind.SurvivorsOutpost:
                    MockPlinth(t, material);
                    Part(t, HexMeshes.Cone, material, new Vector3(0f, 0.08f, 0f), new Vector3(0.5f, 0.55f, 0.5f), Hex("#c98b4a"));
                    break;
                case StructureKind.WaterTower:
                    MockPlinth(t, material);
                    Part(t, Cylinder, material, new Vector3(0f, 0.4f, 0f), new Vector3(0.12f, 0.32f, 0.12f), Hex("#7b5a36"));
                    Part(t, Cylinder, material, new Vector3(0f, 0.86f, 0f), new Vector3(0.46f, 0.16f, 0.46f), Hex("#4f9ad6"));
                    break;
                case StructureKind.Forge:
                    MockPlinth(t, material);
                    Box(t, material, new Vector3(0f, 0.3f, 0f), new Vector3(0.6f, 0.44f, 0.6f), Hex("#5a3a2a"));
                    Part(t, Cylinder, material, new Vector3(0.18f, 0.74f, 0.18f), new Vector3(0.12f, 0.22f, 0.12f), Hex("#e0623a"));
                    break;
                case StructureKind.ElectricStation:
                    MockPlinth(t, material);
                    Box(t, material, new Vector3(0f, 0.26f, 0f), new Vector3(0.5f, 0.36f, 0.5f), Hex("#6d7480"));
                    Part(t, Sphere, material, new Vector3(0f, 0.66f, 0f), new Vector3(0.34f, 0.34f, 0.34f), Hex("#f2d045"));
                    break;
                case StructureKind.ArtilleryTower:
                    MockPlinth(t, material);
                    Part(t, Cylinder, material, new Vector3(0f, 0.4f, 0f), new Vector3(0.4f, 0.32f, 0.4f), Hex("#8b8d93"));
                    var barrel = Part(t, Cylinder, material, new Vector3(0.2f, 0.82f, 0f), new Vector3(0.1f, 0.26f, 0.1f),
                        Hex("#2b2f3a"));
                    barrel.localRotation = Quaternion.Euler(0f, 0f, -60f);
                    break;
                case StructureKind.Barricades:
                    for (var index = 0; index < 3; index += 1)
                    {
                        var spike = Part(t, Cube, material, new Vector3(-0.32f + index * 0.32f, 0.14f, 0f),
                            new Vector3(0.1f, 0.28f, 0.5f), Hex("#9a7648"));
                        spike.localRotation = Quaternion.Euler(index % 2 == 0 ? 30f : -30f, 0f, 0f);
                    }

                    break;
                case StructureKind.CyberpsychoGhetto:
                    MockPlinth(t, material);
                    Box(t, material, new Vector3(-0.15f, 0.34f, 0f), new Vector3(0.3f, 0.52f, 0.3f), Hex("#b34fd1"));
                    Box(t, material, new Vector3(0.2f, 0.24f, 0.1f), new Vector3(0.28f, 0.32f, 0.28f), Hex("#3fd6c8"));
                    break;
                default:
                    Part(t, Cylinder, material, new Vector3(0f, 0.12f, 0f), new Vector3(0.9f, 0.12f, 0.9f),
                        Hex("#4b5560"));
                    Part(t, Cylinder, material, new Vector3(0f, 0.7f, 0f), new Vector3(0.34f, 0.5f, 0.34f),
                        Hex("#7f8a96"));
                    Part(t, Sphere, material, new Vector3(0f, 1.3f, 0f), new Vector3(0.5f, 0.5f, 0.5f), Hex("#58e0c2"));
                    break;
            }

            return root;
        }

        private static Mesh PrimitiveMesh(PrimitiveType type)
        {
            var primitive = GameObject.CreatePrimitive(type);
            var mesh = primitive.GetComponent<MeshFilter>().sharedMesh;
            if (Application.isPlaying)
                Object.Destroy(primitive);
            else
                Object.DestroyImmediate(primitive);

            return mesh;
        }

        /// <summary>
        ///     Turns a standing building into its ruin. A modelled building is made in
        ///     the stages it was built in, so it comes apart the same way: the roof and
        ///     the fittings are gone, the walls stand broken to a third of their height
        ///     and out of true, and rubble lies heaped where they fell. A building with
        ///     no stages is sunk and knocked over, as before.
        /// </summary>
        public static void MakeRuin(GameObject structure, Material material)
        {
            var hasStages = false;
            foreach (var part in structure.GetComponentsInChildren<Transform>(true))
                if (part.name.EndsWith("__S2") || part.name.EndsWith("__S3"))
                {
                    part.gameObject.SetActive(false);
                    hasStages = true;
                }
                else if (part.name.Contains("__") && !part.name.EndsWith("__S0") && !part.name.EndsWith("__S1"))
                {
                    // What turned and flew on the building is gone with its roof.
                    part.gameObject.SetActive(false);
                }
                else if (part.name.EndsWith("__S1"))
                {
                    var scale = part.localScale;
                    part.localScale = new Vector3(scale.x, scale.y * 0.36f, scale.z);
                    part.localRotation = part.localRotation * Quaternion.Euler(2.5f, -3f, 0f);
                    hasStages = true;
                }

            if (!hasStages)
            {
                structure.transform.localScale = new Vector3(1f, 0.35f, 1f);
                structure.transform.localRotation = Quaternion.Euler(6f, 0f, -8f);

                return;
            }

            var rubble = new GameObject("Rubble");
            rubble.transform.SetParent(structure.transform, false);
            var t = rubble.transform;
            var rng = Rng.FromText("rubble:" + structure.transform.parent.name);
            Color[] colors = { Hex("#8b8d93"), Hex("#5b5d66"), Hex("#cdbf9c"), Hex("#4a3324"), Hex("#3a2a40") };
            for (var index = 0; index < 16; index += 1)
            {
                var angle = (float)rng.Next() * Mathf.PI * 2f;
                var reach = 0.12f + Mathf.Sqrt((float)rng.Next()) * 0.46f;
                // The heap is highest in the middle, where the roof came down.
                var size = Mathf.Lerp(0.2f, 0.08f, reach / 0.58f) * (0.7f + (float)rng.Next() * 0.6f);
                var stone = Part(t, Cube, material,
                    new Vector3(Mathf.Cos(angle) * reach, size * 0.3f, Mathf.Sin(angle) * reach),
                    new Vector3(size * 1.3f, size * 0.7f, size),
                    colors[index % colors.Length] * (0.7f + (float)rng.Next() * 0.3f));
                stone.localRotation = Quaternion.Euler((float)rng.Next() * 40f - 20f, (float)rng.Next() * 360f,
                    (float)rng.Next() * 40f - 20f);
            }

            // Two charred beams lie across the heap.
            for (var index = 0; index < 2; index += 1)
            {
                var beam = Part(t, Cube, material,
                    new Vector3(index == 0 ? -0.12f : 0.16f, 0.16f, index == 0 ? 0.08f : -0.1f),
                    new Vector3(0.05f, 0.05f, 0.62f), Hex("#241a14"));
                beam.localRotation = Quaternion.Euler(index == 0 ? 18f : -12f, index == 0 ? 35f : 110f, 0f);
            }
        }

        public static Transform Part(Transform parent, Mesh mesh, Material material, Vector3 position, Vector3 scale,
            Color color)
        {
            var part = new GameObject(mesh.name);
            part.transform.SetParent(parent, false);
            part.transform.localPosition = position;
            part.transform.localScale = scale;
            part.AddComponent<MeshFilter>().sharedMesh = mesh;
            var renderer = part.AddComponent<MeshRenderer>();
            renderer.sharedMaterial = material;
            Paint(renderer, color);

            return part.transform;
        }

        private static void Box(Transform parent, Material material, Vector3 center, Vector3 size, Color color)
        {
            Part(parent, Cube, material, center, size, color);
        }

        /// <summary>The low grey plinth a mock figure stands on, so it reads as a placeholder.</summary>
        private static void MockPlinth(Transform parent, Material material)
        {
            Part(parent, Cylinder, material, new Vector3(0f, 0.04f, 0f), new Vector3(0.8f, 0.04f, 0.8f), Hex("#5d636b"));
        }

        private static void House(Transform parent, Material material, Vector3 position, float size, Color roofColor,
            Color wallColor)
        {
            Box(parent, material, position + Vector3.up * size * 0.35f, new Vector3(size, size * 0.7f, size),
                wallColor);
            var roof = Part(parent, HexMeshes.Cone, material, position + Vector3.up * size * 0.7f,
                new Vector3(size * 0.8f, size * 0.6f, size * 0.8f), roofColor);
            roof.localRotation = Quaternion.Euler(0f, 22.5f, 0f);
        }

        private static void Tree(Transform parent, Material material, Vector3 position, float radius, float height,
            Color color)
        {
            Part(parent, Cylinder, material, position + Vector3.up * height * 0.15f,
                new Vector3(radius * 0.3f, height * 0.15f, radius * 0.3f), Hex("#5b4630"));
            Part(parent, HexMeshes.Cone, material, position + Vector3.up * height * 0.25f,
                new Vector3(radius, height * 0.75f, radius), color);
        }

        public static void Rock(Transform parent, Material material, Rng rng, Vector3 position, float width,
            float height, Color color)
        {
            var scale = 0.7f + (float)rng.Next() * 0.6f;
            var rock = Part(parent, Cube, material, position + Vector3.up * height * scale * 0.4f,
                new Vector3(width, height, width) * scale, color);
            rock.localRotation = Quaternion.Euler((float)rng.Next() * 20f - 10f, (float)rng.Next() * 360f,
                (float)rng.Next() * 20f - 10f);
        }
    }
}