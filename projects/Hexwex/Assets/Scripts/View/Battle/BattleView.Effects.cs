using Hexwex.Core.Battle.Level;
using Hexwex.Core.Battle.Sim;
using Hexwex.View.Island;
using UnityEngine;

namespace Hexwex.View.Battle
{
    public partial class BattleView
    {
        /* ---------- effects ---------- */

        /// <summary>A point of the sim's plane in the world, above the hexes, for an effect or a number.</summary>
        public Vector3 EffectPoint(double x, double y, float height)
        {
            return transform.position + ToWorld(x, y, HexHeight + height);
        }

        /// <summary>
        ///     Shows what the sim says has just happened: a puff where a unit fell or was
        ///     carried off, a burst where a building was razed, and a hex that crumbles
        ///     and falls.
        /// </summary>
        public void PlayEffect(SimEvent simEvent)
        {
            if (_effects.Count >= MaxEffects) return;

            switch (simEvent.Type)
            {
                case SimEventType.Death:
                    AddPuff(simEvent, simEvent.Side == CleanupSide.Player ? ArmyColor : EnemyColor, 0.55f, 0.35f);
                    break;
                case SimEventType.Razed:
                    AddPuff(simEvent, new Color(0.95f, 0.55f, 0.2f), 1.3f, 0.55f);
                    _debris?.Collapse(ToWorld(simEvent.X, simEvent.Y, HexHeight));
                    break;
                case SimEventType.Tripped:
                    AddPuff(simEvent, new Color(1f, 0.72f, 0.2f), 1f, 0.45f);
                    break;
                case SimEventType.Ferry:
                    AddPuff(simEvent, new Color(0.9f, 0.9f, 1f), 0.4f, 0.3f);
                    break;
                case SimEventType.Crumble:
                    // The hex splits into its six wedges and falls away with the rock under it.
                    _debris?.Shatter(ToWorld(simEvent.X, simEvent.Y), HexHeight, CrumbleColor);
                    break;
            }
        }

        private void AddPuff(SimEvent simEvent, Color color, float size, float seconds)
        {
            var puff = Props.Part(transform, Props.Sphere, surfaceMaterial,
                ToWorld(simEvent.X, simEvent.Y, HexHeight + 0.3f), Vector3.zero, color);
            puff.name = "Puff";
            _effects.Add(new Effect { Root = puff, StartAt = Time.unscaledTime, Seconds = seconds, Size = size });
        }

        /// <summary>The fallen tip over, sink into the ground and are gone.</summary>
        private void DrawFallen()
        {
            var now = Time.unscaledTime;
            for (var index = _fallen.Count - 1; index >= 0; index -= 1)
            {
                var effect = _fallen[index];
                var t = (now - effect.StartAt) / effect.Seconds;
                if (t >= 1f)
                {
                    Destroy(effect.Root.gameObject);
                    _fallen.RemoveAt(index);

                    continue;
                }

                var tip = Mathf.SmoothStep(0f, 1f, Mathf.Clamp01(t / 0.45f));
                var euler = effect.Root.localEulerAngles;
                effect.Root.localRotation = Quaternion.Euler(0f, euler.y, tip * 88f);
                var sink = Mathf.Clamp01((t - 0.45f) / 0.55f);
                var position = effect.Root.localPosition;
                effect.Root.localPosition = new Vector3(position.x, position.y - sink * 0.012f, position.z);
                effect.Root.localScale = Vector3.one * (1f - sink * 0.5f);
            }
        }

        private void DrawEffects()
        {
            var now = Time.unscaledTime;
            for (var index = _effects.Count - 1; index >= 0; index -= 1)
            {
                var effect = _effects[index];
                var t = (now - effect.StartAt) / effect.Seconds;
                if (t >= 1f)
                {
                    Destroy(effect.Root.gameObject);
                    _effects.RemoveAt(index);

                    continue;
                }

                if (effect.IsFalling)
                {
                    // The hex drops away under gravity, turning and shrinking as it goes.
                    var position = effect.Root.localPosition;
                    position.y = -9f * t * t;
                    effect.Root.localPosition = position;
                    effect.Root.localRotation = Quaternion.Euler(t * 70f, 0f, t * 40f);
                    effect.Root.localScale = new Vector3(HexInset, HexHeight, HexInset) * (1f - t * 0.6f);
                }
                else
                {
                    // The material is opaque, so a puff swells fast and then shrinks to nothing.
                    var swell = t < 0.3f ? t / 0.3f : 1f - (t - 0.3f) / 0.7f;
                    effect.Root.localScale = Vector3.one * (effect.Size * swell);
                }
            }
        }
    }
}