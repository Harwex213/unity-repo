using System;
using Hexwex.Core.Battle;
using Hexwex.Core.Battle.Level;
using Hexwex.Core.Battle.Sim;
using Hexwex.Core.Model;
using Hexwex.View.Island;
using UnityEngine;

namespace Hexwex.View.Battle
{
    public partial class BattleView
    {
        /* ---------- units ---------- */

        private const float BarHeight = 0.08f;

        /// <summary>How far the dark back of a health bar stands out around the fill.</summary>
        private const float BarBorder = 0.025f;

        private static readonly Color BarBackColor = new(0.06f, 0.06f, 0.08f);

        private void DrawUnits(float alpha, Camera viewCamera)
        {
            _seen.Clear();
            var facing = viewCamera != null ? viewCamera.transform.rotation : Quaternion.identity;

            foreach (var unit in _sim.Units)
            {
                if (!unit.Alive) continue;

                _seen.Add(unit.Id);
                if (!_units.TryGetValue(unit.Id, out var visual))
                {
                    visual = CreateUnit(unit);
                    _units[unit.Id] = visual;
                }

                var x = Mathf.Lerp((float)unit.Px, (float)unit.X, alpha);
                var y = Mathf.Lerp((float)unit.Py, (float)unit.Y, alpha);
                // A hit shows as a short lunge at the target.
                var lunge = Mathf.Clamp01(1f - (_sim.Tick - unit.LastAttackTick + alpha) / 5f) * 9f;
                x += (float)unit.AimX * lunge;
                y += (float)unit.AimY * lunge;
                visual.Root.localPosition = ToWorld(x, y, unit.Node < 0 ? HexHeight + FlyHeight : HexHeight);
                Face(unit, visual, alpha);

                var share = Mathf.Clamp01((float)(unit.Hp / unit.MaxHp));
                visual.Bar.rotation = facing;
                // The fill shrinks to the left; the dark back shows what is lost.
                visual.BarFill.localScale = new Vector3(visual.BarWidth * share, BarHeight, 0.01f);
                visual.BarFill.localPosition = new Vector3(visual.BarWidth * (share - 1f) * 0.5f, 0f, -0.02f);
            }

            _gone.Clear();
            foreach (var id in _units.Keys)
                if (!_seen.Contains(id))
                    _gone.Add(id);

            foreach (var id in _gone)
            {
                // A figure does not vanish: it falls where it stood.
                var fallen = _units[id];
                if (fallen.Model != null)
                {
                    fallen.Bar.gameObject.SetActive(false);
                    _fallen.Add(new Effect { Root = fallen.Root, StartAt = Time.unscaledTime, Seconds = FallSeconds });
                }
                else
                {
                    Destroy(fallen.Root.gameObject);
                }

                _units.Remove(id);
            }
        }

        /// <summary>
        ///     Turns a figure toward its target for a moment after it strikes, and
        ///     otherwise toward where it walks or flies. A unit standing still on a
        ///     sailing island keeps its heading: the island's own motion does not count.
        /// </summary>
        private void Face(SimUnit unit, UnitVisual visual, float alpha)
        {
            if (visual.Model == null) return;

            var dx = unit.X - unit.Px;
            var dy = unit.Y - unit.Py;
            var island = _sim.IslandOf(unit);
            if (island != null)
            {
                dx -= island.Body.X - island.Px;
                dy -= island.Body.Y - island.Py;
            }

            // How fast the unit itself moves, against a full walk of its kind.
            var full = Math.Max(0.2, unit.Stats.Speed) * CleanupCollision.HexStep * CleanupSim.TickSeconds;
            var stride = Mathf.Clamp01((float)(Math.Sqrt(dx * dx + dy * dy) / full));

            if (_sim.Tick - unit.LastAttackTick < FaceTargetTicks)
            {
                dx = unit.AimX;
                dy = unit.AimY;
            }
            else if (dx * dx + dy * dy < 0.25)
            {
                dx = 0;
                dy = 0;
            }

            if (dx != 0 || dy != 0)
            {
                // The sim's y is world -z, and a model's front is its +z.
                var target = Mathf.Atan2((float)dx, (float)-dy) * Mathf.Rad2Deg;
                visual.Yaw = Mathf.MoveTowardsAngle(visual.Yaw, target, TurnDegreesPerSecond * Time.unscaledDeltaTime);
            }

            var strike = (_sim.Tick - unit.LastAttackTick + alpha) / StrikeTicks;
            visual.Pose.Apply(stride, strike, unit.Stats.Projectile != Projectile.None, visual.Yaw,
                Time.unscaledDeltaTime);
        }

        private static GameObject UnitPrefab(string key)
        {
            if (!UnitPrefabs.TryGetValue(key, out var prefab))
            {
                prefab = Resources.Load<GameObject>("Units/" + key);
                UnitPrefabs[key] = prefab;
            }

            return prefab;
        }

        private UnitVisual CreateUnit(SimUnit unit)
        {
            var root = new GameObject(unit.Stats.Key + " " + unit.Id);
            root.transform.SetParent(transform, false);
            var t = root.transform;
            var isPlayer = unit.Side == CleanupSide.Player;
            var color = isPlayer ? ArmyColor : EnemyColor;
            var dark = color * 0.55f;
            var height = 0.5f;
            Transform model = null;

            if (unit.IsStructure)
            {
                // The model belongs to the island; the unit only carries the health bar.
                height = unit.Structure == StructureKind.Stronghold ? 1.7f : 1.2f;
            }
            else if (UnitPrefab(unit.Stats.Key) != null)
            {
                // A modelled figure. The player's wear blue in the model itself; no monster does.
                model = Instantiate(UnitPrefab(unit.Stats.Key), t, false).transform;
                model.name = "Model";
                var filter = model.GetComponentInChildren<MeshFilter>();
                height = filter != null ? filter.sharedMesh.bounds.max.y : height;
            }
            else if (unit.Stats.Flying)
            {
                var size = Mathf.Lerp(0.34f, 0.6f, Mathf.InverseLerp(24f, 96f, unit.Stats.Hp));
                Props.Part(t, Props.Sphere, surfaceMaterial, Vector3.zero, new Vector3(size, size * 0.6f, size * 1.3f),
                    color);
                Props.Part(t, Props.Cube, surfaceMaterial, Vector3.zero, new Vector3(size * 2.6f, 0.03f, size * 0.6f),
                    dark);
                height = size + 0.2f;
            }
            else
            {
                // Bigger creatures stand bigger: the size follows the hit points.
                var size = Mathf.Lerp(1.5f, 3.4f, Mathf.InverseLerp(24f, 450f, unit.Stats.Hp));
                var body = 0.26f * size;
                Props.Part(t, Props.Cylinder, surfaceMaterial, Vector3.up * body * 0.5f,
                    new Vector3(0.2f * size, body * 0.5f, 0.2f * size), color);
                Props.Part(t, Props.Sphere, surfaceMaterial, Vector3.up * (body + 0.08f * size),
                    Vector3.one * 0.18f * size, isPlayer ? new Color(0.95f, 0.85f, 0.7f) : dark);
                if (unit.Stats.Projectile != Projectile.None)
                    // Whoever shoots carries something long.
                    Props.Part(t, Props.Cube, surfaceMaterial, new Vector3(0.14f * size, body * 0.7f, 0f),
                        new Vector3(0.03f, body * 1.3f, 0.03f), new Color(0.3f, 0.22f, 0.14f));

                height = body + 0.3f * size;
            }

            var barWidth = unit.IsStructure ? 0.9f : 0.55f;
            var bar = new GameObject("Health").transform;
            bar.SetParent(t, false);
            bar.localPosition = Vector3.up * (height + 0.12f);
            BarPart(bar, "Back", new Vector3(barWidth + BarBorder * 2f, BarHeight + BarBorder * 2f, 0.01f), BarBackColor);
            var fill = BarPart(bar, "Fill", new Vector3(barWidth, BarHeight, 0.01f),
                isPlayer ? new Color(0.35f, 0.9f, 0.4f) : new Color(0.95f, 0.3f, 0.25f));

            return new UnitVisual
            {
                Root = t, Model = model, Pose = model != null ? new FigurePose(model, unit.Id, unit.Stats.Key) : null,
                Bar = bar, BarFill = fill, BarWidth = barWidth, Height = height, Yaw = isPlayer ? 180f : 0f
            };
        }

        private Transform BarPart(Transform bar, string partName, Vector3 size, Color color)
        {
            var part = Props.Part(bar, Props.Cube, surfaceMaterial, Vector3.zero, size, color);
            part.name = partName;
            // Every unit has a bar, so the bars throw no shadows on the island.
            part.GetComponent<MeshRenderer>().shadowCastingMode = UnityEngine.Rendering.ShadowCastingMode.Off;

            return part;
        }
    }
}