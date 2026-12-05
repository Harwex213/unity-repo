using System;
using System.Collections.Generic;
using Hexwex.Core.Common;
using Hexwex.Core.Model;
using UnityEngine;
using Object = UnityEngine.Object;

namespace Hexwex.View.Island
{
    public static partial class Props
    {
        /// <summary>
        ///     The taiga, in one of five kinds so that no two hexes of it look planted alike: a dark
        ///     spruce forest, a bright pine forest on dry sand and lichen, a larch forest gone gold, a
        ///     mixed forest round an old stone pine, and spruce under snow. Each is a close Civilization
        ///     tile: trees of every age shoulder to shoulder over moss, berries and windfall.
        /// </summary>
        private static void FillTaiga(Transform t, Rng rng)
        {
            Layer Maybe(string name, double chance, float room, float min, float max)
            {
                return new Layer(name, rng.Next() < chance ? 1 : 0, room, min, max);
            }

            switch (Mathf.Min(4, (int)(rng.Next() * 5)))
            {
                case 0:
                    // Dark spruce forest: blue-black spires close together, little light reaching the moss.
                    Fill(t, rng,
                        new Layer("moss", 5, 0.22f, 0.9f, 1.4f),
                        new Layer("spruce_a", 5, 0.19f, 0.85f, 1.15f),
                        new Layer("spruce_b", 5, 0.15f, 0.85f, 1.2f),
                        new Layer("fir_b", 3, 0.15f, 0.85f, 1.1f),
                        new Layer("fir_young", 4, 0.09f, 0.8f, 1.3f),
                        Maybe("fir_dead", 0.6, 0.1f, 0.8f, 1.1f),
                        Maybe("log", 0.7, 0.26f, 0.8f, 1f),
                        Maybe("anthill", 0.5, 0.12f, 0.9f, 1.2f),
                        new Layer("mushrooms", 3, 0.06f, 0.8f, 1.2f),
                        new Layer("bilberry", 4, 0.1f, 0.8f, 1.2f),
                        new Layer("grass_dark", 6, 0.05f, 0.7f, 1.2f));
                    break;
                case 1:
                    // Pine forest: tall orange trunks with their crowns high, light falling on lichen and dry grass, junipers below.
                    Fill(t, rng,
                        new Layer("turf_dry", 3, 0.22f, 0.9f, 1.3f),
                        new Layer("scots_a", 4, 0.19f, 0.85f, 1.1f),
                        new Layer("scots_b", 4, 0.16f, 0.85f, 1.15f),
                        new Layer("fir_young", 3, 0.09f, 0.8f, 1.3f),
                        new Layer("juniper", 3, 0.09f, 0.85f, 1.3f),
                        new Layer("juniper_b", 2, 0.09f, 0.85f, 1.3f),
                        Maybe("anthill", 0.7, 0.12f, 0.9f, 1.2f),
                        Maybe("stump", 0.6, 0.1f, 0.8f, 1.1f),
                        new Layer("lichen_a", 2, 0.12f, 0.8f, 1.1f),
                        new Layer("cowberry", 4, 0.1f, 0.8f, 1.2f),
                        new Layer("straw", 6, 0.05f, 0.7f, 1.1f),
                        new Layer("pebbles", 1, 0.12f, 0.8f, 1.1f));
                    break;
                case 2:
                    // Larch forest in autumn: gold over the dark of the few firs between them.
                    Fill(t, rng,
                        new Layer("moss", 4, 0.22f, 0.9f, 1.4f),
                        new Layer("larch_gold", 5, 0.17f, 0.85f, 1.15f),
                        new Layer("larch_gold_b", 4, 0.13f, 0.85f, 1.2f),
                        new Layer("larch", 2, 0.16f, 0.85f, 1.1f),
                        new Layer("fir_c", 3, 0.13f, 0.85f, 1.15f),
                        Maybe("log", 0.5, 0.26f, 0.8f, 1f),
                        new Layer("shrub_a", 2, 0.1f, 0.8f, 1.1f),
                        new Layer("mushrooms", 2, 0.06f, 0.8f, 1.2f),
                        new Layer("cowberry", 3, 0.1f, 0.8f, 1.2f),
                        new Layer("grass_tall_dry", 2, 0.1f, 0.7f, 1f),
                        new Layer("grass_dark", 6, 0.05f, 0.7f, 1.2f));
                    break;
                case 3:
                    // Mixed taiga round an old stone pine: firs, spruce, a pine and a larch of every age.
                    Fill(t, rng,
                        new Layer("moss", 4, 0.22f, 0.9f, 1.4f),
                        new Layer("cedar", 1, 0.26f, 0.9f, 1.1f),
                        new Layer("fir_a", 2, 0.2f, 0.85f, 1.1f),
                        new Layer("spruce_a", 2, 0.18f, 0.85f, 1.1f),
                        new Layer("scots_a", 2, 0.17f, 0.85f, 1.1f),
                        new Layer("larch", 2, 0.15f, 0.85f, 1.1f),
                        new Layer("fir_b", 3, 0.15f, 0.85f, 1.15f),
                        new Layer("fir_young", 4, 0.09f, 0.8f, 1.3f),
                        Maybe("fir_dead", 0.5, 0.1f, 0.8f, 1.1f),
                        Maybe("log", 0.6, 0.26f, 0.8f, 1f),
                        new Layer("juniper", 2, 0.09f, 0.85f, 1.2f),
                        new Layer("stump", 1, 0.1f, 0.8f, 1.1f),
                        new Layer("mushrooms", 2, 0.06f, 0.8f, 1.2f),
                        new Layer("bilberry", 3, 0.1f, 0.8f, 1.2f),
                        new Layer("grass_dark", 6, 0.05f, 0.7f, 1.2f));
                    break;
                default:
                    // Spruce under snow: white-capped tiers, drifts between the trunks, the dark of a fallen tree.
                    Fill(t, rng,
                        new Layer("snow_a", 3, 0.24f, 0.9f, 1.3f),
                        new Layer("snow_b", 2, 0.22f, 0.9f, 1.3f),
                        new Layer("spruce_snow", 5, 0.18f, 0.85f, 1.15f),
                        new Layer("spruce_snow_b", 6, 0.13f, 0.85f, 1.25f),
                        new Layer("fir_c", 2, 0.13f, 0.85f, 1.1f),
                        Maybe("fir_dead", 0.6, 0.1f, 0.8f, 1.1f),
                        Maybe("log", 0.5, 0.26f, 0.8f, 1f),
                        new Layer("snow_rock_a", 1, 0.1f, 0.7f, 1f),
                        new Layer("juniper_b", 2, 0.09f, 0.85f, 1.2f),
                        new Layer("grass_dark", 4, 0.05f, 0.7f, 1.1f));
                    break;
            }
        }

        /// <summary>
        ///     The scenery of an empty hex. It is seeded by the hex id, so a hex looks
        ///     the same every time it is drawn.
        /// </summary>
        public static GameObject CreateScenery(HexTile hex, Material material, Transform parent)
        {
            _sceneryMaterial = material;
            var root = new GameObject("Scenery");
            root.transform.SetParent(parent, false);
            var rng = Rng.FromText("scenery:" + hex.Id + ":" + hex.Biome);
            var t = root.transform;

            if (ModelScenery(hex, rng, t)) return root;

            switch (hex.Biome)
            {
                case BiomeId.Forrest:
                    Scatter(rng, 5, 0.62f, p => Tree(t, material, p, 0.16f, 0.5f, Hex("#2c5e31")));
                    break;
                case BiomeId.Taiga:
                    Scatter(rng, 5, 0.62f, p => Tree(t, material, p, 0.12f, 0.62f, Hex("#234a3a")));
                    break;
                case BiomeId.Rainforest:
                    Scatter(rng, 7, 0.66f, p => Tree(t, material, p, 0.2f, 0.45f, Hex("#1f6146")));
                    break;
                case BiomeId.Savanna:
                    Scatter(rng, 2, 0.5f, p =>
                    {
                        Part(t, Cylinder, material, p + Vector3.up * 0.14f, new Vector3(0.05f, 0.14f, 0.05f),
                            Hex("#6b5230"));
                        Part(t, Sphere, material, p + Vector3.up * 0.32f, new Vector3(0.42f, 0.12f, 0.42f),
                            Hex("#8a8f3a"));
                    });
                    break;
                case BiomeId.Mountains:
                    Scatter(rng, 3, 0.4f, p =>
                    {
                        var height = 0.7f + (float)rng.Next() * 0.5f;
                        Part(t, HexMeshes.Cone, material, p, new Vector3(0.42f, height, 0.42f), Hex("#7b7d85"));
                        Part(t, HexMeshes.Cone, material, p + Vector3.up * height * 0.62f,
                            new Vector3(0.17f, height * 0.4f, 0.17f), Hex("#f1f4f7"));
                    });
                    break;
                case BiomeId.Volcano:
                    Part(t, HexMeshes.Cone, material, Vector3.zero, new Vector3(0.72f, 0.75f, 0.72f), Hex("#4a2522"));
                    Part(t, Sphere, material, Vector3.up * 0.62f, new Vector3(0.3f, 0.2f, 0.3f), Hex("#ff6a2b"));
                    break;
                case BiomeId.Hills:
                    Scatter(rng, 3, 0.45f,
                        p => Part(t, Sphere, material, p, new Vector3(0.6f, 0.3f, 0.6f), Hex("#7d8c45")));
                    break;
                case BiomeId.Cliffs:
                    Scatter(rng, 3, 0.5f, p => Rock(t, material, rng, p, 0.3f, 0.55f, Hex("#6c7582")));
                    break;
                case BiomeId.Crater:
                    for (var index = 0; index < 7; index += 1)
                    {
                        var angle = index / 7f * Mathf.PI * 2f;
                        Rock(t, material, rng, new Vector3(Mathf.Cos(angle), 0f, Mathf.Sin(angle)) * 0.55f, 0.2f, 0.2f,
                            Hex("#5d544d"));
                    }

                    break;
                case BiomeId.Badlands:
                    Scatter(rng, 4, 0.6f, p => Rock(t, material, rng, p, 0.18f, 0.22f, Hex("#7d4630")));
                    break;
                case BiomeId.Tundra:
                    Scatter(rng, 4, 0.6f, p => Rock(t, material, rng, p, 0.12f, 0.1f, Hex("#6f8279")));
                    break;
                case BiomeId.PolarDesert:
                    Scatter(rng, 3, 0.55f, p => Rock(t, material, rng, p, 0.2f, 0.3f, Hex("#eef6fa")));
                    break;
                case BiomeId.Desert:
                    Scatter(rng, 2, 0.4f,
                        p => Part(t, Sphere, material, p, new Vector3(0.75f, 0.16f, 0.45f), Hex("#e6cd8b")));
                    break;
                case BiomeId.Swamp:
                    Scatter(rng, 3, 0.55f,
                        p => Part(t, Cylinder, material, p + Vector3.up * 0.005f, new Vector3(0.36f, 0.005f, 0.3f),
                            Hex("#39452a")));
                    Scatter(rng, 2, 0.6f, p => Tree(t, material, p, 0.1f, 0.3f, Hex("#4a5a2c")));
                    break;
                case BiomeId.Grassland:
                    Scatter(rng, 6, 0.7f,
                        p => Part(t, HexMeshes.Cone, material, p, new Vector3(0.05f, 0.14f, 0.05f), Hex("#8cc968")));
                    break;
            }

            return root;
        }

        /// <summary>
        ///     The scenery of an empty hex from the modelled pieces of
        ///     <c>Resources/Scenery</c>: a few of them scattered over the hex, turned and
        ///     sized at random, the same way every time for the same hex. Returns
        ///     <c>false</c> when the pieces are not there, and the primitives stand in.
        /// </summary>
        private static bool ModelScenery(HexTile hex, Rng rng, Transform t)
        {
            if (SceneryPrefab("grass") == null) return false;

            switch (hex.Biome)
            {
                case BiomeId.Forrest:
                    // A leafy wood: broad crowns of every age, one turning gold, young trees, ferns and berries under them.
                    Fill(t, rng,
                        new Layer("moss", 3, 0.22f, 0.9f, 1.4f),
                        new Layer("oak_tall", 3, 0.26f, 0.85f, 1.1f),
                        new Layer("beech", 4, 0.22f, 0.85f, 1.15f),
                        new Layer(rng.Next() < 0.5 ? "tree_a" : "tree_b", 3, 0.2f, 0.8f, 1.1f),
                        new Layer("tree_autumn", rng.Next() < 0.6 ? 1 : 0, 0.22f, 0.85f, 1.05f),
                        new Layer("birch_b", 2, 0.16f, 0.8f, 1.05f),
                        new Layer("sapling", 4, 0.1f, 0.8f, 1.3f),
                        new Layer("log", rng.Next() < 0.5 ? 1 : 0, 0.24f, 0.8f, 1f),
                        new Layer("fern_big", 5, 0.1f, 0.8f, 1.2f),
                        new Layer("bush_berry", 2, 0.12f, 0.7f, 1f),
                        new Layer("mushrooms", 2, 0.06f, 0.8f, 1.1f),
                        new Layer("grass_dark", 8, 0.05f, 0.7f, 1.2f),
                        new Layer("flower_white", 2, 0.05f, 0.8f, 1.1f));
                    break;
                case BiomeId.Taiga:
                    FillTaiga(t, rng);
                    break;
                case BiomeId.Rainforest:
                    // The jungle in layers: giants of the canopy over palms and banana, tangled undergrowth of ferns and blooms below.
                    Fill(t, rng,
                        new Layer("moss", 3, 0.22f, 0.9f, 1.4f),
                        new Layer(rng.Next() < 0.5 ? "kapok_a" : "kapok_b", 2, 0.34f, 0.85f, 1.1f),
                        new Layer(rng.Next() < 0.5 ? "jungle_a" : "jungle_b", 4, 0.22f, 0.85f, 1.15f),
                        new Layer("palm", 2, 0.16f, 0.8f, 1.1f),
                        new Layer("banana", 4, 0.14f, 0.85f, 1.2f),
                        new Layer("fern_jungle", 7, 0.1f, 0.85f, 1.3f),
                        new Layer("bloom", 4, 0.1f, 0.8f, 1.2f),
                        new Layer("fern", 4, 0.08f, 0.8f, 1.2f),
                        new Layer("mushrooms", 1, 0.06f, 0.8f, 1.1f),
                        new Layer("grass_lush", 8, 0.06f, 0.7f, 1.1f));
                    break;
                case BiomeId.Savanna:
                    // Burnt gold grass to the knee, one great umbrella tree and a smaller one, a termite mound, a pile of warm rocks.
                    Fill(t, rng,
                        new Layer("turf_dry", 4, 0.24f, 0.9f, 1.4f),
                        new Layer("acacia_big", 1, 0.5f, 0.85f, 1.05f),
                        new Layer("acacia", rng.Next() < 0.7 ? 1 : 0, 0.4f, 0.75f, 0.95f),
                        new Layer("termite", rng.Next() < 0.7 ? 1 : 0, 0.18f, 0.8f, 1.2f),
                        new Layer("kopje", rng.Next() < 0.5 ? 1 : 0, 0.28f, 0.8f, 1.1f),
                        new Layer("bush_dry", 3, 0.14f, 0.8f, 1.2f),
                        new Layer("grass_tall", 12, 0.09f, 0.75f, 1.25f),
                        new Layer("grass_tall_dry", 8, 0.09f, 0.7f, 1.1f),
                        new Layer("straw", 6, 0.05f, 0.8f, 1.3f),
                        new Layer("pebbles_red", 1, 0.12f, 0.8f, 1.1f));
                    break;
                case BiomeId.Mountains:
                    // A whole range on the hex, its foot in scree and a few dark firs that climbed as high as they could.
                    PieceTurned(t, rng.Next() < 0.5 ? "massif_a" : "massif_b", Vector3.zero,
                        0.95f + (float)rng.Next() * 0.15f, (float)rng.Next() * 360f);
                    // The range itself stands in the middle: the rest keeps to its foot.
                    FillAround(t, rng, 0.5f,
                        new Layer("fir_c", 4, 0.12f, 0.7f, 1f),
                        new Layer("fir_young", 4, 0.08f, 0.7f, 1.1f),
                        new Layer("stone_a", 2, 0.16f, 0.8f, 1.1f),
                        new Layer("pebbles", 3, 0.1f, 0.9f, 1.4f),
                        new Layer("grass_dark", 6, 0.05f, 0.6f, 1f));
                    break;
                case BiomeId.Volcano:
                    // The cone fills the hex; at its foot lava pools, thrown rocks, ash and the burnt spikes of trees.
                    PieceTurned(t, "volcano_big", Vector3.zero, 1f, (float)rng.Next() * 360f);
                    FillAround(t, rng, 0.76f,
                        new Layer("lava_pool", 1, 0.2f, 0.8f, 1f),
                        new Layer("basalt_a", 2, 0.12f, 0.8f, 1.1f),
                        new Layer("basalt_b", 2, 0.12f, 0.8f, 1.1f),
                        new Layer("charred_a", 2, 0.08f, 0.8f, 1.2f),
                        new Layer("charred_b", 2, 0.08f, 0.8f, 1.2f),
                        new Layer("ash", 3, 0.14f, 0.8f, 1.2f));
                    break;
                case BiomeId.Hills:
                    // Rolling green rises across the whole hex, rock breaking through, a few trees and bushes on the slopes.
                    PieceTurned(t, rng.Next() < 0.5 ? "hills_a" : "hills_b", Vector3.zero, 1f,
                        (float)rng.Next() * 360f);
                    Fill(t, rng,
                        new Layer("outcrop_a", 1, 0.26f, 0.8f, 1.1f),
                        new Layer("outcrop_b", rng.Next() < 0.6 ? 1 : 0, 0.24f, 0.8f, 1.1f),
                        new Layer("oak", rng.Next() < 0.6 ? 1 : 0, 0.34f, 0.65f, 0.85f),
                        new Layer("birch_b", rng.Next() < 0.5 ? 1 : 0, 0.22f, 0.8f, 1f),
                        new Layer("bush_berry", 2, 0.14f, 0.7f, 1f),
                        new Layer("stone_b", 1, 0.14f, 0.7f, 1f),
                        new Layer("grass_lush_b", 8, 0.08f, 0.7f, 1.1f),
                        new Layer("grass_b", 12, 0.05f, 0.8f, 1.3f),
                        new Layer("flower", 3, 0.05f, 0.9f, 1.2f),
                        new Layer("pebbles", 2, 0.1f, 0.8f, 1.2f));
                    break;
                case BiomeId.Cliffs:
                    // An escarpment: a shelf of bedded rock fills the back of the hex and breaks off in a sheer face,
                    // turf and firs on its top, fallen blocks at its foot; the open ground in front has scree, stacks and hardy firs.
                    // A block of rock stands in the middle, sheer on every side, a meadow with small firs on its top;
                    // round it, out to the edge of the hex, stones, small firs and grass.
                    PieceTurned(t, rng.Next() < 0.5 ? "cliff_island_a" : "cliff_island_b", Vector3.zero, 1f,
                        (float)rng.Next() * 360f);
                    FillAround(t, rng, 0.58f,
                        new Layer("stone_a", 3, 0.14f, 0.6f, 0.9f),
                        new Layer("stone_b", 2, 0.14f, 0.6f, 0.9f),
                        new Layer("fir_young", 5, 0.08f, 0.6f, 0.95f),
                        new Layer("fir_c", 2, 0.1f, 0.5f, 0.7f),
                        new Layer("shrub_a", 2, 0.08f, 0.7f, 1f),
                        new Layer("pebbles", 5, 0.08f, 0.8f, 1.2f),
                        new Layer("moss", 3, 0.14f, 0.7f, 1f),
                        new Layer("grass_dark", 12, 0.04f, 0.6f, 1f),
                        new Layer("grass", 6, 0.04f, 0.6f, 1f));
                    RimStones(t, rng);
                    break;
                case BiomeId.Crater:
                    // The bowl fills the hex; it is turned by a sixth at random so no two craters break the same way.
                    PieceTurned(t, "crater_rim", Vector3.zero, 1f, rng.RandomInt(0, 5) * 60f);
                    for (var index = 0; index < 2; index += 1)
                    {
                        var angle = (float)rng.Next() * Mathf.PI * 2f;
                        var reach = 0.24f + (float)rng.Next() * 0.12f;
                        Piece(t, rng, "vent", new Vector3(Mathf.Cos(angle), 0f, Mathf.Sin(angle)) * reach, 0.8f, 1.2f);
                    }

                    break;
                case BiomeId.Badlands:
                    // Banded red ridges across the hex, a mesa, hoodoos with their cap stones, dead brush and bones.
                    PieceTurned(t, rng.Next() < 0.5 ? "strata_a" : "strata_b", Vector3.zero, 1f,
                        (float)rng.Next() * 360f);
                    Fill(t, rng,
                        new Layer(rng.Next() < 0.5 ? "mesa_a" : "mesa_b", 1, 0.3f, 0.85f, 1.15f),
                        new Layer("hoodoo_a", 2, 0.12f, 0.8f, 1.2f),
                        new Layer("hoodoo_b", 2, 0.12f, 0.8f, 1.2f),
                        new Layer("bones", rng.Next() < 0.4 ? 1 : 0, 0.14f, 0.8f, 1f),
                        new Layer("bush_dead", 4, 0.1f, 0.8f, 1.3f),
                        new Layer("bush_dry", 2, 0.1f, 0.6f, 0.9f),
                        new Layer("pebbles_red", 4, 0.1f, 0.8f, 1.3f),
                        new Layer("straw", 5, 0.05f, 0.6f, 1f));
                    break;
                case BiomeId.Tundra:
                    // Low cold ground: lichen on split stones, drifts of old snow, cotton grass, mats of dwarf birch, a stunted fir or two.
                    Fill(t, rng,
                        new Layer("moss", 4, 0.22f, 0.9f, 1.4f),
                        new Layer(rng.Next() < 0.5 ? "snow_a" : "snow_b", 3, 0.24f, 0.9f, 1.3f),
                        new Layer("lichen_a", 2, 0.2f, 0.8f, 1.2f),
                        new Layer("lichen_b", 2, 0.2f, 0.8f, 1.2f),
                        new Layer("stone_a", 1, 0.2f, 0.8f, 1.1f),
                        new Layer("fir_young", rng.Next() < 0.6 ? 2 : 0, 0.1f, 0.6f, 0.9f),
                        new Layer("shrub_a", 4, 0.12f, 0.8f, 1.3f),
                        new Layer("shrub_b", 3, 0.12f, 0.8f, 1.3f),
                        new Layer("cotton_grass", 10, 0.06f, 0.8f, 1.3f),
                        new Layer("grass_dark", 6, 0.05f, 0.6f, 1f),
                        new Layer("pebbles", 2, 0.1f, 0.8f, 1.2f));
                    break;
                case BiomeId.PolarDesert:
                    // A field of wind-packed snow with a pressure ridge, seracs of blue ice, a frozen pool, rocks showing dark through the white.
                    PieceTurned(t, rng.Next() < 0.5 ? "snowfield_a" : "snowfield_b", Vector3.zero, 1f,
                        rng.RandomInt(0, 5) * 60f);
                    Fill(t, rng,
                        new Layer("frozen_pool", rng.Next() < 0.5 ? 1 : 0, 0.34f, 0.85f, 1.05f),
                        new Layer("serac_a", 2, 0.16f, 0.8f, 1.2f),
                        new Layer("serac_b", 2, 0.16f, 0.8f, 1.2f),
                        new Layer(rng.Next() < 0.5 ? "ice_a" : "ice_b", 2, 0.16f, 0.7f, 1.1f),
                        new Layer("snow_rock_a", 2, 0.14f, 0.8f, 1.2f),
                        new Layer("snow_rock_b", 2, 0.14f, 0.8f, 1.2f),
                        new Layer(rng.Next() < 0.5 ? "snow_a" : "snow_b", 4, 0.18f, 0.9f, 1.3f),
                        new Layer("pebbles", 2, 0.1f, 0.7f, 1f));
                    break;
                case BiomeId.Desert:
                    // Dunes across the hex, a carved sandstone stack, cacti, bones; now and then an oasis under palms.
                    PieceTurned(t, rng.Next() < 0.5 ? "dunes_a" : "dunes_b", Vector3.zero, 1f,
                        (float)rng.Next() * 360f);
                    var hasOasis = rng.Next() < 0.3;
                    Fill(t, rng,
                        new Layer("oasis", hasOasis ? 1 : 0, 0.4f, 0.9f, 1.05f),
                        new Layer("palm", hasOasis ? 2 : 0, 0.12f, 0.85f, 1.1f),
                        new Layer(rng.Next() < 0.5 ? "sandstone_a" : "sandstone_b", rng.Next() < 0.7 ? 1 : 0, 0.24f,
                            0.8f, 1.2f),
                        new Layer("cactus", 2, 0.14f, 0.8f, 1.2f),
                        new Layer("cactus_barrel", 3, 0.1f, 0.8f, 1.2f),
                        new Layer("bones", rng.Next() < 0.5 ? 1 : 0, 0.14f, 0.8f, 1f),
                        new Layer("bush_dry", 3, 0.1f, 0.6f, 0.9f),
                        new Layer("pebbles_red", 2, 0.1f, 0.7f, 1f));
                    break;
                case BiomeId.Swamp:
                    // Dark water in pools that run together, cypresses on their roots, cattails and reeds thick at the edges, a dead snag, a rotten log.
                    PieceTurned(t, rng.Next() < 0.5 ? "bog_a" : "bog_b", Vector3.zero, 1f, (float)rng.Next() * 360f);
                    Fill(t, rng,
                        new Layer(rng.Next() < 0.5 ? "cypress_a" : "cypress_b", 2, 0.26f, 0.85f, 1.1f),
                        new Layer("snag", 1, 0.14f, 0.9f, 1.2f),
                        new Layer("log", rng.Next() < 0.5 ? 1 : 0, 0.24f, 0.8f, 1f),
                        new Layer("cattails", 5, 0.12f, 0.8f, 1.2f),
                        new Layer("reeds", 6, 0.08f, 0.9f, 1.3f),
                        new Layer("mushrooms", 2, 0.06f, 0.8f, 1.1f),
                        new Layer("grass_dark", 10, 0.05f, 0.7f, 1.1f),
                        new Layer("moss", 3, 0.16f, 0.8f, 1.2f));
                    break;
                case BiomeId.Grassland:
                    // Rich grass to the waist, drifts of wildflowers, a pair of birches, a berry bush, now and then a pond.
                    Fill(t, rng,
                        new Layer("turf", 4, 0.24f, 0.9f, 1.4f),
                        new Layer("pond", rng.Next() < 0.35 ? 1 : 0, 0.34f, 0.85f, 1.05f),
                        new Layer(rng.Next() < 0.5 ? "birch_a" : "birch_b", rng.Next() < 0.7 ? 2 : 1, 0.26f, 0.85f,
                            1.15f),
                        new Layer("bush_berry", 2, 0.16f, 0.8f, 1.15f),
                        new Layer("flowers_warm", 3, 0.14f, 0.85f, 1.3f),
                        new Layer("flowers_cool", 2, 0.14f, 0.85f, 1.3f),
                        new Layer("grass_lush", 12, 0.09f, 0.75f, 1.25f),
                        new Layer("grass_lush_b", 8, 0.09f, 0.75f, 1.2f),
                        new Layer("grass", 12, 0.05f, 0.8f, 1.4f),
                        new Layer("flower", 2, 0.05f, 0.9f, 1.2f),
                        new Layer("flower_white", 2, 0.05f, 0.9f, 1.2f),
                        new Layer("pebbles", 1, 0.12f, 0.7f, 1f));
                    break;
                case BiomeId.Plains:
                    // Open dry steppe: patches of ripe grain, turf, a lone tree, hay left out, grass everywhere between.
                    Fill(t, rng,
                        new Layer("turf", 2, 0.24f, 0.9f, 1.4f),
                        new Layer("turf_dry", 3, 0.24f, 0.9f, 1.4f),
                        new Layer(rng.Next() < 0.5 ? "wheat_a" : "wheat_b", 2, 0.36f, 0.85f, 1.1f),
                        new Layer("oak", rng.Next() < 0.5 ? 1 : 0, 0.4f, 0.75f, 0.95f),
                        new Layer("hay", rng.Next() < 0.4 ? 1 : 0, 0.2f, 0.9f, 1.1f),
                        new Layer("bush_dry", 2, 0.14f, 0.8f, 1.1f),
                        new Layer("grass_tall", 6, 0.09f, 0.7f, 1.1f),
                        new Layer("straw", 16, 0.05f, 0.8f, 1.4f),
                        new Layer("flower", 2, 0.05f, 0.9f, 1.2f),
                        new Layer("flower_red", 2, 0.05f, 0.9f, 1.2f),
                        new Layer("pebbles", 1, 0.12f, 0.7f, 1.1f));
                    break;
            }

            return true;
        }

        /// <summary>
        ///     Fills a hex the way a Civilization tile is filled: many pieces packed
        ///     across the whole hexagon, not a few in a circle, none standing in
        ///     another. The layers go in order, the largest first, so the trees find
        ///     room before the grass fills what is left; a piece keeps its own room
        ///     clear, ground cover only half of it. The draws come from the hex's own
        ///     generator, so the same hex looks the same every time.
        /// </summary>
        private static void Fill(Transform parent, Rng rng, params Layer[] layers)
        {
            FillAround(parent, rng, 0f, layers);
        }

        /// <summary>As <see cref="Fill" />, keeping clear of a round middle of that radius, where something big already stands.</summary>
        private static void FillAround(Transform parent, Rng rng, float keepOut, params Layer[] layers)
        {
            FillWhere(parent, rng, at => new Vector2(at.x, at.z).sqrMagnitude >= keepOut * keepOut, layers);
        }

        /// <summary>
        ///     As <see cref="Fill" />, on the open ground in front of a cliff that stands at that turn:
        ///     the cliff's shelf fills the back of the hex, and nothing may stand in it.
        /// </summary>
        private static void FillFront(Transform parent, Rng rng, float yaw, params Layer[] layers)
        {
            var front = new GameObject("Front");
            front.transform.SetParent(parent, false);
            front.transform.localRotation = Quaternion.Euler(0f, yaw, 0f);
            FillWhere(front.transform, rng, at => at.z > 0.16f, layers);
        }

        /// <summary>
        ///     A broken ring of stones along the edge of the hex: boulders, pebbles and lichened
        ///     rocks walk the border, so the hex reads as rough ground to its very rim.
        /// </summary>
        private static void RimStones(Transform parent, Rng rng)
        {
            var rim = new GameObject("Rim");
            rim.transform.SetParent(parent, false);
            string[] kinds = { "stone_a", "stone_b", "pebbles", "stone_b", "stone_a", "pebbles", "lichen_a" };
            var radius = FillRadius * 0.97f;
            for (var side = 0; side < 6; side += 1)
            {
                // Pointy-topped: the corners stand at 30, 90, 150 ... degrees.
                var a = (30f + side * 60f) * Mathf.Deg2Rad;
                var b = (90f + side * 60f) * Mathf.Deg2Rad;
                var from = new Vector3(Mathf.Cos(a), 0f, Mathf.Sin(a)) * radius;
                var to = new Vector3(Mathf.Cos(b), 0f, Mathf.Sin(b)) * radius;
                const int perSide = 8;
                for (var index = 0; index < perSide; index += 1)
                {
                    var along = (index + 0.2f + (float)rng.Next() * 0.6f) / perSide;
                    // Pulled in a little, by a different amount each time, so the line is not ruled.
                    var at = Vector3.Lerp(from, to, along) * (0.9f + (float)rng.Next() * 0.07f);
                    var kind = kinds[(int)((float)rng.Next() * kinds.Length) % kinds.Length];
                    var big = kind.StartsWith("stone");
                    // Now and then a gap, as a real wall of scree has.
                    if (rng.Next() < 0.12) continue;

                    Piece(rim.transform, rng, kind, at, big ? 0.35f : 0.6f, big ? 0.6f : 0.9f);
                }
            }
        }

        private static void FillWhere(Transform parent, Rng rng, Func<Vector3, bool> isOpen, params Layer[] layers)
        {
            var taken = new List<Vector4>();
            foreach (var layer in layers)
                for (var index = 0; index < layer.Count; index += 1)
                for (var attempt = 0; attempt < 24; attempt += 1)
                {
                    var at = PointInHex(rng, FillRadius - layer.Room * 0.35f);
                    var isFree = isOpen(at);
                    foreach (var other in taken)
                    {
                        var room = (layer.Room + other.z) * 0.5f;
                        if ((new Vector2(at.x, at.z) - new Vector2(other.x, other.y)).sqrMagnitude < room * room)
                        {
                            isFree = false;

                            break;
                        }
                    }

                    if (!isFree) continue;

                    Piece(parent, rng, layer.Name, at, layer.MinSize, layer.MaxSize);
                    taken.Add(new Vector4(at.x, at.z, layer.Room, 0f));

                    break;
                }
        }

        /// <summary>A point inside a pointy-topped hexagon of that corner radius, every point as likely.</summary>
        private static Vector3 PointInHex(Rng rng, float radius)
        {
            var half = radius * 0.8660254f;
            for (var attempt = 0; attempt < 16; attempt += 1)
            {
                var x = ((float)rng.Next() * 2f - 1f) * half;
                var z = ((float)rng.Next() * 2f - 1f) * radius;
                if (Mathf.Abs(z) + Mathf.Abs(x) * 0.5773503f <= radius) return new Vector3(x, 0f, z);
            }

            return Vector3.zero;
        }

        /// <summary>A piece at a set turn and size, for one that fills the hex and must line up with it.</summary>
        private static void PieceTurned(Transform parent, string name, Vector3 position, float size, float yaw)
        {
            var prefab = SceneryPrefab(name);
            if (prefab == null) return;

            var made = Object.Instantiate(prefab, parent, false).transform;
            made.name = name;
            made.localPosition = position;
            made.localRotation = Quaternion.Euler(0f, yaw, 0f);
            made.localScale = Vector3.one * size;

            // A piece that has life of its own, as the volcano's smoke and fire, gets it here.
            if (name == "volcano_big" && _sceneryMaterial != null)
                made.gameObject.AddComponent<BuildingLife>().Bind(_sceneryMaterial);
        }

        private static void Piece(Transform parent, Rng rng, string name, Vector3 position, float minSize,
            float maxSize)
        {
            var prefab = SceneryPrefab(name);
            // The draws are made even when a piece is missing, so the rest of the hex does not shift.
            var yaw = (float)rng.Next() * 360f;
            var size = Mathf.Lerp(minSize, maxSize, (float)rng.Next());
            if (prefab == null) return;

            var made = Object.Instantiate(prefab, parent, false).transform;
            made.name = name;
            made.localPosition = position;
            made.localRotation = Quaternion.Euler(0f, yaw, 0f);
            made.localScale = Vector3.one * size;
        }

        private static GameObject SceneryPrefab(string name)
        {
            if (!SceneryPrefabs.TryGetValue(name, out var prefab))
            {
                prefab = Resources.Load<GameObject>("Scenery/" + name);
                SceneryPrefabs[name] = prefab;
            }

            return prefab;
        }

        private static void Scatter(Rng rng, int count, float radius, Action<Vector3> place)
        {
            for (var index = 0; index < count; index += 1)
            {
                var angle = (float)rng.Next() * Mathf.PI * 2f;
                var distance = Mathf.Sqrt((float)rng.Next()) * radius;
                place(new Vector3(Mathf.Cos(angle) * distance, 0f, Mathf.Sin(angle) * distance));
            }
        }

        /// <summary>One kind of piece to fill a hex with: how many, how much room each needs, how big it may be.</summary>
        private readonly struct Layer
        {
            public readonly string Name;
            public readonly int Count;
            public readonly float Room;
            public readonly float MinSize;
            public readonly float MaxSize;

            public Layer(string name, int count, float room, float minSize, float maxSize)
            {
                Name = name;
                Count = count;
                Room = room;
                MinSize = minSize;
                MaxSize = maxSize;
            }
        }
    }
}