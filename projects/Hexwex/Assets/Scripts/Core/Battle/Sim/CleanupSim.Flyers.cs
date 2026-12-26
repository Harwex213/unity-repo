using System;
using Hexwex.Core.Battle.Level;

namespace Hexwex.Core.Battle.Sim
{
    public partial class CleanupSim
    {
        /* ---------- flyers ---------- */

        private int HoverNodeAt(double x, double y)
        {
            var best = -1;
            var bestDistance = HoverRadius;

            foreach (var island in Islands)
            {
                if (island.State != IslandState.Active && island.State != IslandState.Cleared) continue;

                if (CleanupMath.Hypot(island.CenterX - x, island.CenterY - y) >
                    island.Body.Radius + HoverRadius) continue;

                foreach (var node in island.Nodes)
                {
                    var distance = CleanupMath.Hypot(_nodeX[node] - x, _nodeY[node] - y);
                    if (distance < bestDistance)
                    {
                        best = node;
                        bestDistance = distance;
                    }
                }
            }

            return best;
        }

        /// <summary>How far a flyer hits. A range over one hex step counts as it is.</summary>
        private static double ReachOfFlyer(SimUnit unit)
        {
            return unit.Stats.Range > 1 ? unit.Stats.Range * HexStep : FlyerReach;
        }

        private SimUnit FlyerTarget(SimUnit unit)
        {
            if (unit.Side == CleanupSide.Player)
            {
                var own = Islands[0];
                var ownX = own.CenterX;
                var ownY = own.CenterY;

                return NearestFoe(unit, PlayerFlyerAggro,
                    foe => CleanupMath.Hypot(foe.X - ownX, foe.Y - ownY) < PlayerFlyerLeash);
            }

            var home = Islands[unit.HomeIsland];
            var homeX = home.CenterX;
            var homeY = home.CenterY;

            bool Allowed(SimUnit foe)
            {
                var nearFlyer = CleanupMath.Hypot(foe.X - unit.X, foe.Y - unit.Y) < EnemyFlyerAggro;

                return nearFlyer && CleanupMath.Hypot(foe.X - homeX, foe.Y - homeY) < EnemyFlyerLeash;
            }

            // A flyer in reach of a unit fights it; otherwise it raids the nearest building.
            var fighter = NearestFoe(unit, ReachOfFlyer(unit) * 1.5, foe => !foe.IsStructure && Allowed(foe));

            return fighter ?? NearestFoe(unit, EnemyFlyerAggro * 2, Allowed);
        }

        private void StepFlyer(SimUnit unit, double dt)
        {
            var target = FlyerTarget(unit);
            var reach = ReachOfFlyer(unit);
            double goalX;
            double goalY;
            double pace = 1;

            if (target != null)
            {
                var toX = target.X - unit.X;
                var toY = target.Y - unit.Y;
                var range = CleanupMath.Hypot(toX, toY);
                if (range == 0) range = 1;

                if (range <= reach && unit.Cooldown <= 0) Attack(unit, target);

                // It hangs just short of the target instead of sitting on it.
                var standoff = reach * 0.7;
                goalX = target.X - toX / range * standoff;
                goalY = target.Y - toY / range * standoff;
            }
            else
            {
                var homeIsland = Islands[unit.Side == CleanupSide.Player ? 0 : unit.HomeIsland];
                var home = homeIsland.IsGone ? Islands[0] : homeIsland;
                double orbit = 50 + unit.Id % 4 * 18;
                var angle = Tick * TickSeconds * 0.6 + unit.Id;
                goalX = home.CenterX + Math.Cos(angle) * orbit;
                goalY = home.CenterY + Math.Sin(angle) * orbit * 0.7;
                pace = 0.6;
            }

            var dx = goalX - unit.X;
            var dy = goalY - unit.Y;
            var distance = CleanupMath.Hypot(dx, dy);
            var maxSpeed = unit.Stats.Speed * HexStep * pace;
            var desiredX = distance > 1 ? dx / distance * Math.Min(maxSpeed, distance * 3) : 0;
            var desiredY = distance > 1 ? dy / distance * Math.Min(maxSpeed, distance * 3) : 0;

            foreach (var other in Units)
            {
                if (other == unit || !other.Alive || other.Node >= 0) continue;

                var ox = unit.X - other.X;
                var oy = unit.Y - other.Y;
                var gap = CleanupMath.Hypot(ox, oy);
                if (gap > 0 && gap < FlyerSeparation)
                {
                    desiredX += ox / gap * maxSpeed * 0.5;
                    desiredY += oy / gap * maxSpeed * 0.5;
                }
            }

            var response = Math.Min(1, FlyerSteering * dt);
            unit.Vx += (desiredX - unit.Vx) * response;
            unit.Vy += (desiredY - unit.Vy) * response;
            unit.X += unit.Vx * dt;
            unit.Y += unit.Vy * dt;
        }
    }
}