using System;
using System.Collections.Generic;
using System.Linq;
using Hexwex.Core.Battle.Level;

namespace Hexwex.Core.Battle.Sim
{
    public partial class CleanupSim
    {
        /* ---------- ground movement ---------- */

        private void Walk(SimUnit unit, double pace, double dt)
        {
            // A bridge that breaks under a walking unit sends it back to its own hex.
            if (unit.NextNode >= 0 && (!AreLinked(unit.Node, unit.NextNode) || !NodeActive(unit.NextNode)))
            {
                unit.NextNode = -1;
                unit.IdlePath.Clear();
            }

            var goalNode = unit.NextNode >= 0 ? unit.NextNode : unit.Node;
            // Where the unit stands on the goal node, in the frame of its own island.
            var frame = Islands[_nodeIsland[unit.Node]].Body;
            var goalX = _nodeX[goalNode] + unit.SlotX - frame.X;
            var goalY = _nodeY[goalNode] + unit.SlotY - frame.Y;
            var dx = goalX - unit.Lx;
            var dy = goalY - unit.Ly;
            var distance = CleanupMath.Hypot(dx, dy);
            var step = unit.Stats.Speed * HexStep * pace * dt;

            if (distance <= step)
            {
                unit.Lx = goalX;
                unit.Ly = goalY;

                if (unit.NextNode >= 0)
                {
                    var arrived = unit.NextNode;
                    var body = Islands[_nodeIsland[arrived]].Body;
                    unit.Node = arrived;
                    unit.NextNode = -1;
                    unit.Lx = _nodeX[arrived] + unit.SlotX - body.X;
                    unit.Ly = _nodeY[arrived] + unit.SlotY - body.Y;
                }

                return;
            }

            unit.Lx += dx / distance * step;
            unit.Ly += dy / distance * step;
        }

        /// <summary>BFS path from <paramref name="from" /> to the first node that <paramref name="isGoal" /> accepts.</summary>
        private List<int> PathTo(int from, Func<int, bool> isGoal, bool crossBridges)
        {
            var previous = new Dictionary<int, int> { { from, -1 } };
            var queue = new List<int> { from };

            for (var head = 0; head < queue.Count; head += 1)
            {
                var node = queue[head];
                if (node != from && isGoal(node))
                {
                    var path = new List<int>();
                    var cursor = node;
                    while (cursor != from)
                    {
                        path.Insert(0, cursor);
                        cursor = previous[cursor];
                    }

                    return path;
                }

                var links = crossBridges ? LinksOf(node) : _innerLinks[node];
                foreach (var neighbor in links)
                    if (!previous.ContainsKey(neighbor) && NodeActive(neighbor))
                    {
                        previous[neighbor] = node;
                        queue.Add(neighbor);
                    }
            }

            return new List<int>();
        }

        /// <summary>The foreign island this island's idle units should gather to face.</summary>
        private int RallyIsland(SimIsland island)
        {
            var best = -1;
            var bestGap = RallyGap;

            foreach (var other in Islands)
            {
                if (other.Side == island.Side || other.State != IslandState.Active) continue;

                var gap = GapBetween(island.Index, other.Index);
                if (gap < bestGap)
                {
                    best = other.Index;
                    bestGap = gap;
                }
            }

            return best;
        }

        /// <summary>Wandering, gathering on the rim facing a foe, or walking home.</summary>
        private void Idle(SimUnit unit, double dt)
        {
            if (unit.NextNode < 0 && unit.IdlePath.Count > 0)
            {
                unit.NextNode = unit.IdlePath[0];
                unit.IdlePath.RemoveAt(0);
            }

            if (unit.NextNode >= 0)
            {
                Walk(unit, IdlePace, dt);

                return;
            }

            Walk(unit, IdlePace, dt);
            unit.IdleWait -= dt;
            if (unit.IdleWait > 0) return;

            unit.IdleWait = IdleWaitMin + _rng.Next() * IdleWaitSpread;
            var hereIsland = _nodeIsland[unit.Node];
            var home = unit.Side == CleanupSide.Player ? 0 : unit.HomeIsland;

            if (hereIsland != home)
            {
                var homeState = Islands[home].State;
                if (homeState == IslandState.Active || homeState == IslandState.Cleared)
                {
                    unit.IdlePath = PathTo(unit.Node, node => _nodeIsland[node] == home, true);
                    unit.IdleWait = 0.3;
                }

                if (unit.IdlePath.Count > 0) return;
            }

            var island = Islands[hereIsland];
            var rally = RallyIsland(island);

            if (rally >= 0)
            {
                var targetX = Islands[rally].CenterX;
                var targetY = Islands[rally].CenterY;
                // OrderBy is stable, as the prototype's sort is.
                var facing = island.Nodes
                    .OrderBy(node => CleanupMath.Hypot(_nodeX[node] - targetX, _nodeY[node] - targetY))
                    .Take(RallyNodes)
                    .ToList();
                var goal = facing[_rng.NextIndex(facing.Count)];
                if (goal != unit.Node) unit.IdlePath = PathTo(unit.Node, node => node == goal, false);

                unit.IdleWait *= 0.5;

                return;
            }

            // A short stroll: one or two hexes in a random direction.
            var links = _innerLinks[unit.Node];
            if (links.Count > 0 && _rng.Next() < 0.7)
                unit.IdlePath = new List<int> { links[_rng.NextIndex(links.Count)] };
        }

        private void StepGroundUnit(SimUnit unit, double dt)
        {
            var onBridge = unit.NextNode >= 0 && _nodeIsland[unit.NextNode] != _nodeIsland[unit.Node];
            var target = onBridge ? null : TargetForGround(unit);

            if (target != null)
            {
                // A unit finishes the step it is in before it swings.
                var walking = unit.NextNode >= 0;
                Walk(unit, 1, dt);
                if (!walking && unit.Cooldown <= 0) Attack(unit, target);

                unit.IdlePath.Clear();

                return;
            }

            if (unit.NextNode < 0)
            {
                var flow = unit.Side == CleanupSide.Player ? _flowToEnemy : _flowToPlayer;
                var here = flow[unit.Node];
                var chases = here > 0 && (unit.Side == CleanupSide.Player || here <= EnemyChaseSteps);

                if (chases)
                {
                    var options = LinksOf(unit.Node).FindAll(node => flow[node] == here - 1 && NodeActive(node));
                    if (options.Count > 0)
                    {
                        unit.NextNode = options[(unit.Id + Tick / TickHz) % options.Count];
                        unit.IdlePath.Clear();
                    }
                }
            }

            if (unit.NextNode >= 0 && unit.IdlePath.Count == 0)
            {
                Walk(unit, 1, dt);

                return;
            }

            Idle(unit, dt);
        }
    }
}