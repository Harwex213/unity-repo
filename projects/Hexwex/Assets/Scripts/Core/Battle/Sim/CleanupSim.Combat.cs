using System;
using Hexwex.Core.Battle.Level;
using Hexwex.Core.Common;

namespace Hexwex.Core.Battle.Sim
{
    public partial class CleanupSim
    {
        /* ---------- combat ---------- */

        private void Hurt(SimUnit target, double amount)
        {
            if (!target.Alive) return;

            target.Hp -= amount;
            target.LastHurtTick = Tick;
            PushEvent(new SimEvent
            {
                Type = SimEventType.Hit, X = target.X, Y = target.Y, Amount = Math.Max(1, JsMath.Round(amount)),
                Side = target.Side
            });

            if (target.IsStructure) StructureHpByHex[target.StructureHex] = Math.Max(0, target.Hp);

            if (target.Hp > 0) return;

            target.Alive = false;
            target.Hp = 0;

            if (target.IsStructure)
            {
                Razed += 1;
                PushEvent(new SimEvent { Type = SimEventType.Razed, X = target.X, Y = target.Y });

                return;
            }

            PushEvent(new SimEvent { Type = SimEventType.Death, X = target.X, Y = target.Y, Side = target.Side });

            if (target.Side == CleanupSide.Player)
                Lost.Add((Unit)target.Stats);
            else
                Kills += 1;
        }

        private void Attack(SimUnit unit, SimUnit target)
        {
            var dx = target.X - unit.X;
            var dy = target.Y - unit.Y;
            var distance = CleanupMath.Hypot(dx, dy);
            if (distance == 0) distance = 1;

            unit.AimX = dx / distance;
            unit.AimY = dy / distance;
            unit.LastAttackTick = Tick;
            unit.Cooldown = unit.Stats.Cooldown;
            var damage = unit.Damage * (1 - DamageRoll / 2 + _rng.Next() * DamageRoll);

            if (unit.Stats.Projectile != Projectile.None)
            {
                Projectiles.Add(new SimProjectile
                {
                    Kind = unit.Stats.Projectile,
                    Side = unit.Side,
                    TargetId = target.Id,
                    Damage = damage,
                    FromX = unit.X,
                    FromY = unit.Y,
                    Duration = Math.Max(TickSeconds * 2, distance / ProjectileSpeed(unit.Stats.Projectile)),
                    TargetX = target.X,
                    TargetY = target.Y,
                    X = unit.X,
                    Y = unit.Y,
                    Px = unit.X,
                    Py = unit.Y
                });

                return;
            }

            Hurt(target, damage);
        }

        private static double ProjectileSpeed(Projectile kind)
        {
            switch (kind)
            {
                case Projectile.Stone: return 420;
                case Projectile.Arrow: return 560;
                case Projectile.Bullet: return 1100;
                case Projectile.Hex: return 320;
                default: return 760;
            }
        }

        /// <summary>
        ///     The nearest living foe in sight that <paramref name="accept" /> allows, by straight distance. The fog hides a
        ///     foe that is not close by.
        /// </summary>
        private SimUnit NearestFoe(SimUnit unit, double maxDistance, Func<SimUnit, bool> accept)
        {
            SimUnit best = null;
            var bestDistance = maxDistance;

            foreach (var other in Units)
            {
                if (!other.Alive || other.Side == unit.Side ||
                    !CleanupFog.Sees(unit.InFog, unit.X, unit.Y, other.InFog, other.X, other.Y)) continue;

                var distance = CleanupMath.Hypot(other.X - unit.X, other.Y - unit.Y);
                if (distance <= bestDistance && accept(other))
                {
                    best = other;
                    bestDistance = distance;
                }
            }

            return best;
        }

        /// <summary>
        ///     A foe a ground unit can hit from where it stands. Monsters hit units in
        ///     reach first and turn on buildings only when no unit is in reach.
        /// </summary>
        private SimUnit TargetForGround(SimUnit unit)
        {
            var isRanged = unit.Stats.Range > 1;

            bool InReach(SimUnit foe)
            {
                if (isRanged) return true;

                if (foe.Node < 0) return CleanupMath.Hypot(foe.X - unit.X, foe.Y - unit.Y) <= FlyerReach;

                return AreLinked(unit.Node, foe.Node);
            }

            var reach = isRanged ? unit.Stats.Range * HexStep : HexStep * 1.9;
            var fighter = NearestFoe(unit, reach, foe => !foe.IsStructure && InReach(foe));

            return fighter ?? NearestFoe(unit, reach, foe => foe.IsStructure && InReach(foe));
        }

        /// <summary>
        ///     The tripwire of a building goes off once a battle, under the nearest ground
        ///     monster that has come onto the player's island within its range. The range is
        ///     more than the building's own hex: a monster fights a building from outside it.
        /// </summary>
        private void StepMine(SimUnit unit)
        {
            if (unit.Mine == null) return;

            var target = NearestFoe(unit, unit.Mine.Range * HexStep, foe => foe.Node >= 0 && _nodeIsland[foe.Node] == 0);
            if (target == null) return;

            PushEvent(new SimEvent { Type = SimEventType.Tripped, X = target.X, Y = target.Y, Side = target.Side });
            Hurt(target, unit.Mine.Damage);
            unit.Mine = null;
        }

        /// <summary>The stronghold and a building with a turret shoot the nearest monster in range. Other buildings only stand.</summary>
        private void StepStructure(SimUnit unit)
        {
            StepMine(unit);
            if (unit.Damage <= 0 || unit.Cooldown > 0) return;

            var target = NearestFoe(unit, unit.Stats.Range * HexStep, foe => true);
            if (target != null) Attack(unit, target);
        }
    }
}