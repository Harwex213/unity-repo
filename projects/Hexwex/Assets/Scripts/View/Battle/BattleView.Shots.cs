using Hexwex.Core.Battle;
using Hexwex.View.Island;
using UnityEngine;

namespace Hexwex.View.Battle
{
    public partial class BattleView
    {
        /* ---------- shots ---------- */

        private void DrawShots(float alpha)
        {
            for (var index = 0; index < _sim.Projectiles.Count; index += 1)
            {
                var shot = _sim.Projectiles[index];
                if (index >= _shots.Count)
                {
                    var created = Props.Part(transform, Props.Sphere, surfaceMaterial, Vector3.zero,
                        Vector3.one * 0.12f, Color.white);
                    created.name = "Shot";
                    _shots.Add(created);
                }

                var visual = _shots[index];
                if (!visual.gameObject.activeSelf) visual.gameObject.SetActive(true);

                var x = Mathf.Lerp((float)shot.Px, (float)shot.X, alpha);
                var y = Mathf.Lerp((float)shot.Py, (float)shot.Y, alpha);
                visual.localPosition = ToWorld(x, y, HexHeight + ShotHeight);
                visual.localScale = Vector3.one *
                                    (shot.Kind == Projectile.Hex || shot.Kind == Projectile.Bolt ? 0.18f : 0.1f);
                Props.Paint(visual.GetComponent<MeshRenderer>(), ShotColor(shot.Kind));
            }

            for (var index = _sim.Projectiles.Count; index < _shots.Count; index += 1)
                if (_shots[index].gameObject.activeSelf)
                    _shots[index].gameObject.SetActive(false);
        }

        private static Color ShotColor(Projectile kind)
        {
            switch (kind)
            {
                case Projectile.Stone: return new Color(0.6f, 0.6f, 0.6f);
                case Projectile.Arrow: return new Color(0.85f, 0.75f, 0.5f);
                case Projectile.Bullet: return new Color(0.2f, 0.2f, 0.22f);
                case Projectile.Hex: return new Color(0.75f, 0.3f, 0.95f);
                default: return new Color(0.5f, 0.85f, 1f);
            }
        }
    }
}