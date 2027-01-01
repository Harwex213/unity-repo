using System;
using System.Collections.Generic;
using System.Linq;
using Hexwex.Core.Battle.Level;
using Hexwex.Core.Catalog;
using Hexwex.Core.Common;
using Hexwex.Core.Island;
using Hexwex.Core.Model;

namespace Hexwex.Core.Battle.Sim
{
    public partial class CleanupSim
    {
        /* ---------- setup ---------- */

        private static void HexCenter(CleanupHex hex, out double x, out double y)
        {
            HexMath.HexToPixel(hex.Q, hex.R, HexMath.HexSize, out x, out y);
        }

        private static Body CreateBody(IReadOnlyList<CleanupHex> hexes, double x, double y, double mass)
        {
            var body = new Body { X = x, Y = y, InvMass = 1 / mass };
            SetBodyShape(body, hexes);

            return body;
        }

        /// <summary>The hex centres, the centroid and the radius of a body, from its hexes.</summary>
        private static void SetBodyShape(Body body, IReadOnlyList<CleanupHex> hexes)
        {
            body.LocalX = new double[hexes.Count];
            body.LocalY = new double[hexes.Count];
            for (var index = 0; index < hexes.Count; index += 1)
                HexCenter(hexes[index], out body.LocalX[index], out body.LocalY[index]);

            if (hexes.Count > 0)
            {
                var extent = CleanupLevel.Extent(hexes);
                body.CenterX = extent.Cx;
                body.CenterY = extent.Cy;
                body.Radius = extent.Radius;
            }
        }

        private static void UpdateExtent(SimIsland island)
        {
            var body = island.Body;
            if (body.LocalX.Length == 0) return;

            island.MinX = body.LocalX.Min() - HexMath.HexSize;
            island.MaxX = body.LocalX.Max() + HexMath.HexSize;
            island.MinY = body.LocalY.Min() - HexMath.HexSize;
            island.MaxY = body.LocalY.Max() + HexMath.HexSize;
        }

        /// <summary>The neighbours of every hex of an island, inside the island.</summary>
        private void RebuildInnerLinks(SimIsland island)
        {
            var byCell = new Dictionary<Axial, int>();
            for (var index = 0; index < island.Hexes.Count; index += 1)
                byCell[new Axial(island.Hexes[index].Q, island.Hexes[index].R)] = index;

            for (var index = 0; index < island.Hexes.Count; index += 1)
            {
                var links = new List<int>();
                foreach (var step in HexMath.Directions)
                    if (byCell.TryGetValue(new Axial(island.Hexes[index].Q + step.Q, island.Hexes[index].R + step.R),
                            out var neighbor))
                        links.Add(island.Nodes[neighbor]);

                _innerLinks[island.Nodes[index]] = links;
            }
        }

        /// <summary>The node indices of an island, sorted so that units spread from its middle.</summary>
        private List<int> SpawnNodes(SimIsland island, int preferHex)
        {
            var originX = island.Body.CenterX;
            var originY = island.Body.CenterY;
            if (preferHex >= 0) HexCenter(island.Hexes[preferHex], out originX, out originY);

            var entries = new List<KeyValuePair<int, double>>();
            for (var index = 0; index < island.Hexes.Count; index += 1)
            {
                HexCenter(island.Hexes[index], out var x, out var y);
                entries.Add(new KeyValuePair<int, double>(island.Nodes[index],
                    CleanupMath.Hypot(x - originX, y - originY) + _rng.Next() * 20));
            }

            return entries.OrderBy(entry => entry.Value).Select(entry => entry.Key).ToList();
        }

        private void AddUnit(Combatant stats, CleanupSide side, int homeIsland, int node, double growth)
        {
            var id = _nextUnitId;
            _nextUnitId += 1;
            // A golden-angle spiral: every unit on a hex gets its own spot.
            var angle = id * 2.39996;
            double radius = 10 + id % 3 * 9;
            var island = Islands[homeIsland];
            HexCenter(island.Hexes[_nodeHex[node]], out var centerX, out var centerY);
            var slotX = Math.Cos(angle) * radius;
            var slotY = Math.Sin(angle) * radius * 0.7;
            var lx = centerX + slotX;
            var ly = centerY + slotY;
            var x = island.Body.X + lx;
            var y = island.Body.Y + ly;
            var maxHp = JsMath.Round(stats.Hp * growth);

            // The draws keep the prototype's order: the cooldown, then the idle wait.
            var cooldown = _rng.Next() * stats.Cooldown;
            var idleWait = _rng.Next() * IdleWaitSpread;

            Units.Add(new SimUnit
            {
                Id = id,
                Side = side,
                Stats = stats,
                MaxHp = maxHp,
                Damage = stats.Damage * growth,
                HomeIsland = homeIsland,
                SlotX = slotX,
                SlotY = slotY,
                Hp = maxHp,
                Node = stats.Flying ? -1 : node,
                Lx = lx,
                Ly = ly,
                X = x,
                Y = stats.Flying ? y - 10 : y,
                Px = x,
                Py = y,
                Cooldown = cooldown,
                IdleWait = idleWait
            });
        }

        /// <summary>
        ///     A building or the stronghold, as a combatant that never moves. Monsters
        ///     attack it like a unit. The stronghold and a turret shoot back with bolts.
        /// </summary>
        private void AddStructure(CleanupHex hex, int index)
        {
            if (hex.MaxHp <= 0) return;

            StructureHpByHex[index] = hex.Hp;
            if (hex.Hp <= 0) return;

            var defends = hex.Stronghold;
            var turret = hex.Attack;
            var stats = new Combatant
            {
                Key = defends ? "stronghold" : Buildings.Get(hex.Building.Value).ArtName,
                LabelKey = defends ? "stronghold.name" : "building." + Buildings.Get(hex.Building.Value).Key + ".name",
                Icon = defends ? Stronghold.ArtName : Buildings.Get(hex.Building.Value).ArtName,
                Hp = hex.MaxHp,
                Damage = defends ? StructureHp.DefenseDamage : turret?.Damage ?? 0,
                Cooldown = defends ? StructureHp.DefenseCooldown : turret?.Cooldown ?? 0,
                Range = defends ? StructureHp.DefenseRange : turret?.Range ?? 0,
                Projectile = defends || turret != null ? Projectile.Bolt : Projectile.None
            };
            var island = Islands[0];
            HexCenter(hex, out var centerX, out var centerY);
            var id = _nextUnitId;
            _nextUnitId += 1;
            StructuresAtStart += 1;

            Units.Add(new SimUnit
            {
                Id = id,
                Side = CleanupSide.Player,
                Stats = stats,
                Structure = defends ? StructureKind.Stronghold : StructureHp.ToKind(hex.Building.Value),
                StructureHex = index,
                MaxHp = hex.MaxHp,
                Damage = stats.Damage,
                Mine = hex.Mine,
                Hp = hex.Hp,
                Node = island.Nodes[index],
                Lx = centerX,
                Ly = centerY,
                X = island.Body.X + centerX,
                Y = island.Body.Y + centerY,
                Px = island.Body.X + centerX,
                Py = island.Body.Y + centerY
            });
        }

        private void PushEvent(SimEvent simEvent)
        {
            _events.Add(simEvent);
            if (_events.Count > MaxEvents) _events.RemoveRange(0, _events.Count - MaxEvents);
        }

        private double GapBetween(int a, int b)
        {
            return _gaps[a * Islands.Count + b];
        }

        private bool NodeActive(int node)
        {
            if (_nodeGone[node]) return false;

            var state = Islands[_nodeIsland[node]].State;

            return state == IslandState.Active || state == IslandState.Cleared;
        }
    }
}