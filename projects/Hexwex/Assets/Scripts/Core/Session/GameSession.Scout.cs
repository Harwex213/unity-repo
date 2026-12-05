using System;
using Hexwex.Core.Common;
using Hexwex.Core.Economy;
using Hexwex.Core.Globe;
using Hexwex.Core.Island;
using Hexwex.Core.Model;

namespace Hexwex.Core.Session
{
    public partial class GameSession
    {
        public bool IsExplorationOpen => Stage == GameStage.Play && Phase == Phase.Scout && Outcome == null;

        /// <summary>Spends scouting on one frontier cell and reveals what is in it.</summary>
        public bool Scout(string cellId)
        {
            if (!IsExplorationOpen) return false;

            var player = Human;
            var check = WorldRules.CheckScout(World, player.CellId, cellId, player.Resources[ResourceId.Scouting]);
            if (!check.Ok) return Refuse(check.Refusal);

            World.Get(cellId).Revealed = true;
            player.Resources[ResourceId.Scouting] -= check.Cost;
            RaiseChanged();

            return true;
        }

        /// <summary>One flight per turn, and only to a free cell that touches the current one.</summary>
        public bool MoveIsland(string cellId)
        {
            if (!IsExplorationOpen) return false;

            var player = Human;
            var refusal = WorldRules.MoveRefusal(World, player.CellId, cellId, MovedThisTurn);
            if (refusal != null) return Refuse(refusal);

            var target = World.Get(cellId);
            World.Get(player.CellId).OwnerId = null;
            target.OwnerId = player.Id;
            target.Revealed = true;
            // Flying into an island cell wakes its wild islands for the cleanup.
            target.Activated = target.Activated || target.Kind == CellKind.Island;
            player.CellId = cellId;
            MovedThisTurn = true;
            RaiseChanged();

            return true;
        }

        /// <summary>
        ///     Closing the scout phase. An island that did not fly leaves its whole
        ///     toxicity in the cell, and the trail may throw an event back at it.
        /// </summary>
        private void SettleExploration()
        {
            var player = Human;
            var here = World.Get(player.CellId);
            if (MovedThisTurn || here == null) return;

            // The trail takes the island's hex load, not the meter: the meter is the
            // island's own reckoning, the trail is what it leaves in the world.
            here.ToxicTrail += Tax.TotalToxicity(player);

            var rng = Rng.FromText(Nickname + ":trail:" + Turn);
            var trailEvent = TrailEvents.Roll(here.ToxicTrail, rng);
            if (trailEvent == null) return;

            LastTrailEvent = trailEvent;
            var pool = player.Resources;

            switch (trailEvent.Id)
            {
                case TrailEventId.Bandits:
                    pool[ResourceId.Stone] = (int)Math.Floor(pool[ResourceId.Stone] * 0.75);
                    pool[ResourceId.Wood] = (int)Math.Floor(pool[ResourceId.Wood] * 0.75);
                    break;
                case TrailEventId.Undead:
                    Population.LosePeople(player, 2);
                    break;
                case TrailEventId.Madness:
                    var moved = Math.Min(2, pool[ResourceId.Population]);
                    pool[ResourceId.Mad] += moved;
                    Population.LosePeople(player, moved);
                    break;
                default:
                    // The worm: it eats a building and leaves the hex filthy.
                    var built = player.Hexes.FindAll(hex => hex.Building.HasValue);
                    if (built.Count > 0)
                    {
                        var victim = built[rng.NextIndex(built.Count)];
                        victim.Building = null;
                        victim.Toxicity = Math.Min(100, victim.Toxicity + 30);
                    }

                    break;
            }
        }
    }
}