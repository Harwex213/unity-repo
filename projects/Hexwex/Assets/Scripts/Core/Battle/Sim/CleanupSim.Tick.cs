using System;
using System.Collections.Generic;
using System.Linq;
using Hexwex.Core.Battle.Level;
using Hexwex.Core.Common;

namespace Hexwex.Core.Battle.Sim
{
    public partial class CleanupSim
    {
        /* ---------- the tick ---------- */

        private void StepProjectiles(double dt)
        {
            if (Projectiles.Count == 0) return;

            var byId = new Dictionary<int, SimUnit>();
            foreach (var unit in Units) byId[unit.Id] = unit;

            foreach (var shot in Projectiles)
            {
                shot.Px = shot.X;
                shot.Py = shot.Y;
                byId.TryGetValue(shot.TargetId, out var target);
                if (target != null && target.Alive)
                {
                    shot.TargetX = target.X;
                    shot.TargetY = target.Y;
                }

                shot.Age += dt;
                var t = Math.Min(1, shot.Age / shot.Duration);
                shot.X = shot.FromX + (shot.TargetX - shot.FromX) * t;
                shot.Y = shot.FromY + (shot.TargetY - shot.FromY) * t;

                if (t >= 1)
                {
                    shot.Done = true;
                    if (target != null && target.Alive) Hurt(target, shot.Damage);
                }
            }

            Projectiles.RemoveAll(shot => shot.Done);
        }

        /// <summary>Carries a unit to a home node, as when a lost island leaves it behind.</summary>
        private void FerryHome(SimUnit unit, int node)
        {
            var player = Islands[0];
            PushEvent(new SimEvent { Type = SimEventType.Ferry, X = unit.X, Y = unit.Y });
            unit.Node = node;
            unit.NextNode = -1;
            unit.IdlePath.Clear();
            unit.Lx = _nodeX[node] + unit.SlotX - player.Body.X;
            unit.Ly = _nodeY[node] + unit.SlotY - player.Body.Y;
            unit.X = player.Body.X + unit.Lx;
            unit.Y = player.Body.Y + unit.Ly;
            unit.Px = unit.X;
            unit.Py = unit.Y;
            PushEvent(new SimEvent { Type = SimEventType.Ferry, X = unit.X, Y = unit.Y });
        }

        private void GrowNodes(int count)
        {
            var before = _nodeIsland.Length;
            Array.Resize(ref _nodeIsland, count);
            Array.Resize(ref _nodeHex, count);
            Array.Resize(ref _nodeX, count);
            Array.Resize(ref _nodeY, count);
            Array.Resize(ref _nodeGone, count);
            Array.Resize(ref _flowToEnemy, count);
            Array.Resize(ref _flowToPlayer, count);
            for (var node = before; node < count; node += 1)
            {
                _flowToEnemy[node] = -1;
                _flowToPlayer[node] = -1;
                _innerLinks.Add(new List<int>());
                _bridgeLinks.Add(new List<int>());
            }
        }

        /// <summary>
        ///     Joins a cleared island to the player's island. Its hexes snap to the
        ///     player's lattice at the docking offset and become hexes of the player's
        ///     island, in the same pattern. Units on them come along. The merged island
        ///     is one rigid body from now on. Returns false when no hex would connect.
        /// </summary>
        private bool AttachIsland(SimIsland island)
        {
            var player = PlayerIsland;
            if (player == null) return false;

            var dx = island.Body.X - player.Body.X;
            var dy = island.Body.Y - player.Body.Y;
            var plan = CleanupAttach.Plan(player.Hexes, island.Hexes, dx, dy);
            if (plan == null) return false;

            HexMath.HexToPixel(plan.OffsetQ, plan.OffsetR, HexMath.HexSize, out var offsetX, out var offsetY);
            var firstNew = _nodeIsland.Length;
            var newNodeOf = new Dictionary<int, int>();

            GrowNodes(firstNew + plan.Kept.Count);
            var structuresBefore = StructureHpByHex.Length;
            Array.Resize(ref StructureHpByHex, player.Hexes.Count + plan.Kept.Count);
            for (var index = structuresBefore; index < StructureHpByHex.Length; index += 1)
                StructureHpByHex[index] = -1;

            for (var order = 0; order < plan.Kept.Count; order += 1)
            {
                var hex = island.Hexes[plan.Kept[order]];
                var q = hex.Q + plan.OffsetQ;
                var r = hex.R + plan.OffsetR;
                var node = firstNew + order;
                newNodeOf[island.Nodes[plan.Kept[order]]] = node;
                _nodeIsland[node] = 0;
                _nodeHex[node] = player.Hexes.Count;
                player.Nodes.Add(node);
                _annexed.Add(new AnnexedHex { Q = q, R = r, Biome = hex.Biome, Toxicity = hex.Toxicity });
                // A wild island brings no buildings: only its ground joins.
                var joined = hex.Clone();
                joined.Id = HexMath.HexId(q, r);
                joined.Q = q;
                joined.R = r;
                joined.Building = null;
                joined.Stronghold = false;
                joined.Hp = 0;
                joined.MaxHp = 0;
                joined.Attack = null;
                joined.Mine = null;
                player.Hexes.Add(joined);
            }

            // The neighbours of every player hex, old and new.
            RebuildInnerLinks(player);

            // One rigid body: the union of hexes, the summed mass and momentum.
            var body = player.Body;
            var playerMass = 1 / body.InvMass;
            var joinedMass = plan.Kept.Count * 1.5;
            body.Vx = (body.Vx * playerMass + island.Body.Vx * joinedMass) / (playerMass + joinedMass);
            body.Vy = (body.Vy * playerMass + island.Body.Vy * joinedMass) / (playerMass + joinedMass);
            body.InvMass = 1 / (playerMass + joinedMass);
            SetBodyShape(body, player.Hexes);
            UpdateExtent(player);
            player.Shape += 1;
            for (var index = 0; index < player.Nodes.Count; index += 1)
            {
                _nodeX[player.Nodes[index]] = body.X + body.LocalX[index];
                _nodeY[player.Nodes[index]] = body.Y + body.LocalY[index];
            }

            // Units on the joining island now stand on the player's island.
            var homeNodes = SpawnNodes(player, -1);
            var spare = 0;
            foreach (var unit in Units)
            {
                if (unit.NextNode >= 0 && _nodeIsland[unit.NextNode] == island.Index)
                    unit.NextNode = newNodeOf.TryGetValue(unit.NextNode, out var nextNode) ? nextNode : -1;

                if (!unit.Alive || unit.Node < 0 || _nodeIsland[unit.Node] != island.Index) continue;

                unit.IdlePath.Clear();
                if (!newNodeOf.TryGetValue(unit.Node, out var node))
                {
                    // Its hex clashed and was dropped: the unit is carried onto the island.
                    FerryHome(unit, homeNodes[spare % homeNodes.Count]);
                    spare += 1;

                    continue;
                }

                unit.Node = node;
                unit.Lx += offsetX;
                unit.Ly += offsetY;
            }

            island.State = IslandState.Attached;
            island.StateTick = Tick;
            island.Body.Solid = false;
            island.Joined = plan.Kept.Count;
            PushEvent(new SimEvent { Type = SimEventType.Attached, Island = island.Index, Joined = plan.Kept.Count });

            return true;
        }

        /// <summary>
        ///     The life of an enemy island after its last monster: it floats free as a
        ///     husk, joins the player's island the moment the two touch, or drifts off
        ///     and is lost if nobody docks it in time.
        /// </summary>
        private void StepIslandStates()
        {
            foreach (var island in Islands)
            {
                if (island.Side != CleanupSide.Enemy) continue;

                if (island.State == IslandState.Active && GarrisonAlive(island.Index) == 0)
                {
                    island.State = IslandState.Cleared;
                    island.StateTick = Tick;
                    // A cleared island is a husk: the player's island may shove it aside.
                    island.Body.Anchored = false;
                    PushEvent(new SimEvent { Type = SimEventType.Cleared, Island = island.Index });
                }

                if (island.State != IslandState.Cleared) continue;

                // Touching the player's island: it joins at once.
                if (GapBetween(0, island.Index) < CleanupCollision.BridgeGap && AttachIsland(island)) continue;

                if ((Tick - island.StateTick) * TickSeconds < LostAfter) continue;

                // Gone for good. Player units still on it are carried home; monsters go with it.
                var player = PlayerIsland;
                var homeNodes = player != null ? SpawnNodes(player, -1) : new List<int>();
                var slot = 0;
                foreach (var unit in Units)
                {
                    if (!unit.Alive || unit.Node < 0 || _nodeIsland[unit.Node] != island.Index) continue;

                    if (unit.Side == CleanupSide.Player && homeNodes.Count > 0)
                    {
                        FerryHome(unit, homeNodes[slot % homeNodes.Count]);
                        slot += 1;
                    }
                    else
                    {
                        unit.Alive = false;
                    }
                }

                island.State = IslandState.Lost;
                island.StateTick = Tick;
                island.Body.Solid = false;
                PushEvent(new SimEvent { Type = SimEventType.Lost, Island = island.Index });
            }
        }

        private void StepStatus()
        {
            if (Status != SimStatus.Running) return;

            // A level with no enemy islands ends at once: there is nothing to clear.
            var allSunk = Islands.All(island => island.Side != CleanupSide.Enemy || island.IsGone);
            // Defeat is the last building or the stronghold falling. A wiped army alone
            // does not end the battle: the stronghold keeps shooting.
            var islandRuined = StructuresAtStart > 0 && !Units.Exists(unit => unit.Alive && unit.IsStructure);

            if (!allSunk && !islandRuined)
            {
                _endingTick = -1;

                return;
            }

            if (_endingTick < 0) _endingTick = Tick;

            var waited = (Tick - _endingTick) * TickSeconds;
            if (islandRuined && waited >= LossDelay)
                Status = SimStatus.Lost;
            else if (allSunk && !islandRuined && waited >= WinDelay) Status = SimStatus.Won;
        }

        /// <summary>
        ///     The retreat costs the units that are not home: a ground unit standing on
        ///     another island stays behind and is lost. Flyers keep up with the island.
        /// </summary>
        private void LeaveBattle()
        {
            foreach (var unit in Units)
            {
                if (!unit.Alive || unit.Side != CleanupSide.Player || unit.Node < 0) continue;

                if (_nodeIsland[unit.Node] != 0)
                {
                    unit.Alive = false;
                    unit.Hp = 0;
                    Lost.Add((Unit)unit.Stats);
                    PushEvent(new SimEvent { Type = SimEventType.Death, X = unit.X, Y = unit.Y, Side = unit.Side });
                }
            }

            Units.RemoveAll(unit => !unit.Alive);
            Status = SimStatus.Retreated;
        }

        /// <summary>
        ///     The way out, and the place to hide. The player's island is hidden while
        ///     its centre is in the fog, and it leaves the battle once it has sailed
        ///     through the whole depth of it. <see cref="ExitProgress" /> shows how far it
        ///     has come. Coming back out takes a little more than going in, so an island
        ///     on the very edge does not flicker in and out of sight.
        /// </summary>
        private void StepExit()
        {
            var player = PlayerIsland;
            if (player == null || player.Hexes.Count == 0) return;

            var depth = Fog.DepthAt(player.CenterX, player.CenterY);
            var hidden = Hidden ? depth > -FogShy : depth > 0;
            if (hidden != Hidden)
            {
                Hidden = hidden;
                PushEvent(new SimEvent
                {
                    Type = hidden ? SimEventType.Hid : SimEventType.Showed, X = player.CenterX, Y = player.CenterY,
                    Side = CleanupSide.Player
                });
            }

            ExitProgress = Math.Max(0, Math.Min(1, depth / CleanupFog.Depth));

            if (depth >= CleanupFog.Depth && Status == SimStatus.Running) LeaveBattle();
        }

        /// <summary>
        ///     Takes hexes out of an island. Their nodes are marked gone; the rest of the
        ///     island keeps its nodes, renumbered by hex. Monsters on a lost hex fall
        ///     with it; the player's units are carried home, as from a lost island. A
        ///     building on a lost hex of the player's island is razed with it.
        /// </summary>
        private void RemoveHexes(SimIsland island, List<int> removedList)
        {
            var removed = new HashSet<int>(removedList);
            var keep = Enumerable.Range(0, island.Hexes.Count).Where(index => !removed.Contains(index)).ToList();
            var newIndex = new Dictionary<int, int>();
            for (var index = 0; index < keep.Count; index += 1) newIndex[keep[index]] = index;

            var goneNodes = new HashSet<int>(removedList.Select(index => island.Nodes[index]));

            foreach (var index in removedList)
            {
                var node = island.Nodes[index];
                _nodeGone[node] = true;
                PushEvent(new SimEvent
                    { Type = SimEventType.Crumble, Island = island.Index, X = _nodeX[node], Y = _nodeY[node] });

                if (island.Index == 0) _destroyedHexIds.Add(island.Hexes[index].Id);
            }

            foreach (var node in island.Nodes)
                if (goneNodes.Contains(node))
                    _innerLinks[node] = new List<int>();
                else
                    _innerLinks[node].RemoveAll(goneNodes.Contains);

            if (island.Index == 0) StructureHpByHex = keep.Select(old => StructureHpByHex[old]).ToArray();

            island.Hexes = keep.Select(index => island.Hexes[index]).ToList();
            island.Nodes = keep.Select(index => island.Nodes[index]).ToList();
            for (var index = 0; index < island.Nodes.Count; index += 1) _nodeHex[island.Nodes[index]] = index;

            island.Shape += 1;
            SetBodyShape(island.Body, island.Hexes);
            UpdateExtent(island);

            var home = PlayerIsland;
            var homeNodes = home != null && home.Hexes.Count > 0 ? SpawnNodes(home, -1) : new List<int>();
            var slot = 0;

            foreach (var unit in Units)
            {
                if (!unit.Alive) continue;

                if (unit.IsStructure && island.Index == 0)
                {
                    if (newIndex.TryGetValue(unit.StructureHex, out var moved))
                    {
                        unit.StructureHex = moved;
                    }
                    else
                    {
                        unit.Alive = false;
                        unit.Hp = 0;
                        Razed += 1;
                        PushEvent(new SimEvent { Type = SimEventType.Razed, X = unit.X, Y = unit.Y });
                    }

                    continue;
                }

                if (unit.NextNode >= 0 && goneNodes.Contains(unit.NextNode)) unit.NextNode = -1;

                if (unit.IdlePath.Exists(goneNodes.Contains)) unit.IdlePath.Clear();

                if (unit.Node < 0 || !goneNodes.Contains(unit.Node)) continue;

                if (unit.Side == CleanupSide.Player && homeNodes.Count > 0)
                {
                    FerryHome(unit, homeNodes[slot % homeNodes.Count]);
                    slot += 1;

                    continue;
                }

                unit.Alive = false;
                unit.Hp = 0;
                PushEvent(new SimEvent { Type = SimEventType.Death, X = unit.X, Y = unit.Y, Side = unit.Side });
                if (unit.Side == CleanupSide.Player)
                    Lost.Add((Unit)unit.Stats);
                else
                    Kills += 1;
            }

            Units.RemoveAll(unit => !unit.Alive);

            if (island.Hexes.Count == 0)
            {
                island.State = IslandState.Lost;
                island.StateTick = Tick;
                island.Body.Solid = false;
                PushEvent(new SimEvent { Type = SimEventType.Lost, Island = island.Index });
            }
        }
    }
}