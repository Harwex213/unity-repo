using System;
using System.Collections.Generic;
using Hexwex.Core.Battle.Level;

namespace Hexwex.Core.Battle.Sim
{
    public partial class CleanupSim
    {
        /* ---------- islands ---------- */

        /// <summary>The nearest enemy island that sails at the player. Only one does at a time, so the player is never boxed in.</summary>
        private int LeadApproacher()
        {
            var player = PlayerIsland;
            // An island in the fog is out of sight: nobody sails after it.
            if (player == null || Hidden) return -1;

            var best = -1;
            var bestDistance = ApproachRadius;

            foreach (var island in Islands)
            {
                if (island.Side != CleanupSide.Enemy || island.State != IslandState.Active ||
                    island.Behavior != IslandBehavior.Approach) continue;

                var distance = CleanupMath.Hypot(player.CenterX - island.CenterX, player.CenterY - island.CenterY);
                if (distance < bestDistance)
                {
                    best = island.Index;
                    bestDistance = distance;
                }
            }

            return best;
        }

        /// <summary>
        ///     Keeps enemy islands and husks in the clearing. One that drifts or is
        ///     pushed to the fog stops at its edge. The player's island goes where it
        ///     is steered: the fog is its way out.
        /// </summary>
        private void KeepOutOfFog()
        {
            foreach (var island in Islands)
            {
                if (island.IsGone || island.Hexes.Count == 0 || island.Side == CleanupSide.Player) continue;

                var body = island.Body;
                var over = Fog.DepthAt(island.CenterX, island.CenterY) + body.Radius + FogShy;
                if (over <= 0) continue;

                var outX = island.CenterX - Fog.CenterX;
                var outY = island.CenterY - Fog.CenterY;
                var length = CleanupMath.Hypot(outX, outY);
                if (length == 0) continue;

                outX /= length;
                outY /= length;
                body.X -= outX * over;
                body.Y -= outY * over;
                var outward = body.Vx * outX + body.Vy * outY;
                if (outward > 0)
                {
                    body.Vx -= outward * outX;
                    body.Vy -= outward * outY;
                }
            }
        }

        private void SteerIslands(double dt)
        {
            var player = PlayerIsland;
            var approacher = LeadApproacher();

            foreach (var island in Islands)
            {
                var body = island.Body;
                island.Px = body.X;
                island.Py = body.Y;

                if (island.IsGone) continue;

                if (island.Side == CleanupSide.Player)
                {
                    var length = CleanupMath.Hypot(_inputX, _inputY);
                    var steering = length > 0.01;
                    if (steering)
                    {
                        body.Vx += _inputX / length * PlayerAcceleration * dt;
                        body.Vy += _inputY / length * PlayerAcceleration * dt;
                    }

                    var drag = Math.Exp(-(steering ? PlayerDragSteering : PlayerDragIdle) * dt);
                    body.Vx *= drag;
                    body.Vy *= drag;
                    var speed = CleanupMath.Hypot(body.Vx, body.Vy);
                    if (speed > PlayerMaxSpeed)
                    {
                        body.Vx *= PlayerMaxSpeed / speed;
                        body.Vy *= PlayerMaxSpeed / speed;
                    }
                }
                else
                {
                    double desiredX = 0;
                    double desiredY = 0;

                    // A docked island holds still, so the fight on the bridge stays put.
                    var docked = GapBetween(0, island.Index) < HexStep * 0.2;

                    if (island.State == IslandState.Active && !docked)
                    {
                        var time = Tick * TickSeconds * 0.12 + island.WobblePhase;
                        var wobbleX = island.HomeX + Math.Cos(time) * DriftWobble;
                        var wobbleY = island.HomeY + Math.Sin(time * 1.3) * DriftWobble;
                        desiredX = (wobbleX - body.X) * 0.2;
                        desiredY = (wobbleY - body.Y) * 0.2;
                        var drift = CleanupMath.Hypot(desiredX, desiredY);
                        if (drift > DriftMaxSpeed)
                        {
                            desiredX *= DriftMaxSpeed / drift;
                            desiredY *= DriftMaxSpeed / drift;
                        }

                        if (island.Index == approacher && player != null)
                        {
                            var dx = player.CenterX - island.CenterX;
                            var dy = player.CenterY - island.CenterY;
                            var distance = CleanupMath.Hypot(dx, dy);
                            if (distance < ApproachRadius && distance > 0)
                            {
                                desiredX = dx / distance * ApproachSpeed;
                                desiredY = dy / distance * ApproachSpeed;
                            }
                        }
                    }

                    // An undocked husk drifts away from the player after a while.
                    var sinceCleared = (Tick - island.StateTick) * TickSeconds;
                    if (island.State == IslandState.Cleared && sinceCleared > DriftDelay && player != null)
                    {
                        var awayX = island.CenterX - player.CenterX;
                        var awayY = island.CenterY - player.CenterY;
                        var away = CleanupMath.Hypot(awayX, awayY);
                        if (away == 0) away = 1;

                        desiredX = awayX / away * DriftAwaySpeed;
                        desiredY = awayY / away * DriftAwaySpeed;
                    }

                    var response = Math.Min(1, EnemyResponse * dt);
                    body.Vx += (desiredX - body.Vx) * response;
                    body.Vy += (desiredY - body.Vy) * response;
                }

                body.X += body.Vx * dt;
                body.Y += body.Vy * dt;
            }

            KeepOutOfFog();
            CleanupCollision.Solve(_bodies);
            // The solver may push an island into the fog; the fog wins.
            KeepOutOfFog();
        }

        /// <summary>Node positions, bridges and island gaps.</summary>
        private void RefreshWorld()
        {
            for (var node = 0; node < _nodeIsland.Length; node += 1)
            {
                _bridgeLinks[node].Clear();
                if (_nodeGone[node]) continue;

                var body = Islands[_nodeIsland[node]].Body;
                _nodeX[node] = body.X + body.LocalX[_nodeHex[node]];
                _nodeY[node] = body.Y + body.LocalY[_nodeHex[node]];
            }

            CleanupCollision.FindBridges(_bodies, _bridges, _distances);
            for (var index = 0; index < _gaps.Length; index += 1) _gaps[index] = double.PositiveInfinity;

            foreach (var pair in _distances)
            {
                _gaps[pair.A * Islands.Count + pair.B] = pair.Gap;
                _gaps[pair.B * Islands.Count + pair.A] = pair.Gap;
            }

            foreach (var bridge in _bridges)
            {
                var nodeA = Islands[bridge.A].Nodes[bridge.HexA];
                var nodeB = Islands[bridge.B].Nodes[bridge.HexB];
                _bridgeLinks[nodeA].Add(nodeB);
                _bridgeLinks[nodeB].Add(nodeA);
            }
        }

        private List<int> LinksOf(int node)
        {
            var inner = _innerLinks[node];
            var bridged = _bridgeLinks[node];
            if (bridged.Count == 0) return inner;

            var all = new List<int>(inner);
            all.AddRange(bridged);

            return all;
        }

        private bool AreLinked(int a, int b)
        {
            return a == b || _innerLinks[a].Contains(b) || _bridgeLinks[a].Contains(b);
        }

        /// <summary>Multi-source BFS from every node that holds a unit of <paramref name="goalSide" />.</summary>
        private void BuildFlow(CleanupSide goalSide, int[] flow)
        {
            for (var index = 0; index < flow.Length; index += 1) flow[index] = -1;

            var queue = new List<int>();

            foreach (var unit in Units)
            {
                if (!unit.Alive || unit.Side != goalSide) continue;

                var node = unit.Node >= 0 ? unit.Node : unit.HoverNode;
                if (node >= 0 && flow[node] == -1 && NodeActive(node))
                {
                    flow[node] = 0;
                    queue.Add(node);
                }
            }

            for (var head = 0; head < queue.Count; head += 1)
            {
                var node = queue[head];
                var next = flow[node] + 1;

                foreach (var neighbor in LinksOf(node))
                    if (flow[neighbor] == -1 && NodeActive(neighbor))
                    {
                        flow[neighbor] = next;
                        queue.Add(neighbor);
                    }
            }
        }
    }
}