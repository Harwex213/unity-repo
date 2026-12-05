using Hexwex.Core.Battle.Sim;
using Hexwex.Core.Catalog;
using Hexwex.Core.Common;
using Hexwex.Core.Island;
using Hexwex.Core.Model;
using Hexwex.View.Island;
using UnityEngine;

namespace Hexwex.View.Battle
{
    public partial class BattleView
    {
        /* ---------- islands ---------- */

        private void DrawIsland(SimIsland island, IslandVisual visual, float alpha, bool repaint)
        {
            // An island that joined has become hexes of the player's island; a lost one is gone.
            var isShown = !island.IsGone && island.Hexes.Count > 0;
            if (visual.Root.gameObject.activeSelf != isShown) visual.Root.gameObject.SetActive(isShown);

            if (!isShown) return;

            var x = Mathf.Lerp((float)island.Px, (float)island.Body.X, alpha);
            var y = Mathf.Lerp((float)island.Py, (float)island.Body.Y, alpha);
            visual.Root.localPosition = ToWorld(x, y);

            var razed = island.Index == 0 ? _sim.Razed : 0;
            if (visual.Shape != island.Shape || visual.Razed != razed)
            {
                visual.Shape = island.Shape;
                visual.Razed = razed;
                visual.State = island.State;
                RebuildIsland(island, visual);
            }
            else if (repaint || visual.State != island.State)
            {
                visual.State = island.State;
                PaintIsland(island, visual);
            }
        }

        private void RebuildIsland(SimIsland island, IslandVisual visual)
        {
            for (var index = visual.Root.childCount - 1; index >= 0; index -= 1)
                Destroy(visual.Root.GetChild(index).gameObject);

            visual.Tops.Clear();

            for (var index = 0; index < island.Hexes.Count; index += 1)
            {
                var hex = island.Hexes[index];
                var rng = Rng.FromText("battle:" + island.Id + ":" + hex.Id);

                var cell = new GameObject("Hex " + hex.Id);
                cell.transform.SetParent(visual.Root, false);
                cell.transform.localPosition = ToWorld(island.Body.LocalX[index], island.Body.LocalY[index]);

                var top = new GameObject("Top");
                top.transform.SetParent(cell.transform, false);
                top.transform.localScale = new Vector3(HexInset, HexHeight, HexInset);
                var ground = Props.Ground != null ? Props.Ground : surfaceMaterial;
                top.AddComponent<MeshFilter>().sharedMesh = HexMeshes.Tile;
                var topRenderer = top.AddComponent<MeshRenderer>();
                topRenderer.sharedMaterials = new[] { ground, ground };
                top.AddComponent<MeshCollider>().sharedMesh = HexMeshes.Prism;
                var handle = top.AddComponent<BattleHexHandle>();
                handle.Island = island.Index;
                handle.Hex = index;
                visual.Tops.Add(topRenderer);

                var rock = Props.Part(cell.transform, HexMeshes.Root, ground, Vector3.zero,
                    new Vector3(HexInset, 0.7f + (float)rng.Next() * 1.3f, HexInset),
                    RootColor * (0.85f + (float)rng.Next() * 0.3f));
                rock.name = "Root";

                // What still stands on the player's island: the stronghold and the buildings.
                if (island.Index == 0 && index < _sim.StructureHpByHex.Length && hex.MaxHp > 0)
                {
                    var kind = hex.Stronghold ? StructureKind.Stronghold : StructureHp.ToKind(hex.Building.Value);
                    var hp = _sim.StructureHpByHex[index];
                    var structure = Props.CreateStructure(kind, surfaceMaterial, cell.transform);
                    structure.transform.localPosition = Vector3.up * HexHeight;
                    if (hp <= 0)
                        // What was razed stays as its ruin: broken walls and a heap of rubble.
                        Props.MakeRuin(structure, surfaceMaterial);
                }
            }

            PaintIsland(island, visual);
        }

        private void PaintIsland(SimIsland island, IslandVisual visual)
        {
            for (var index = 0; index < island.Hexes.Count && index < visual.Tops.Count; index += 1)
            {
                var hex = island.Hexes[index];
                var biome = Biomes.Get(hex.Biome);
                var toxicity = Mathf.Clamp01(hex.Toxicity / 100f) * 0.75f;
                var top = Color.Lerp(Props.Hex(biome.Color), ToxicColor, toxicity);
                var side = Color.Lerp(Props.Hex(biome.EdgeColor), ToxicColor * 0.6f, toxicity);

                // A cleared island is an empty husk until it is docked.
                if (island.State == IslandState.Cleared)
                {
                    top = Color.Lerp(top, HuskColor, 0.45f);
                    side = Color.Lerp(side, HuskColor * 0.6f, 0.45f);
                }

                if (island.Index == _targetIsland && index == _targetHex) top = Color.Lerp(top, TargetColor, 0.7f);

                Props.PaintGround(visual.Tops[index], top, hex.Biome);
                Props.Paint(visual.Tops[index], side, 1);
            }
        }
    }
}