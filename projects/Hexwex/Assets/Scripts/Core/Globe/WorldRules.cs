using System;
using System.Collections.Generic;
using Hexwex.Core.Localization;
using Hexwex.Core.Model;

namespace Hexwex.Core.Globe
{
    /// <summary>
    ///     The rules of the scouting phase (<c>core/world-rules.ts</c>), kept pure so
    ///     the session, the cell panel and the globe all read the same answer.
    ///     - Fog. A cell is revealed once scouted or visited. An unrevealed cell that
    ///     touches a revealed one is the frontier: the player can scout it. Every
    ///     other cell is fogged: the player sees the land and sea from orbit, but
    ///     nothing on them.
    ///     - Scouting. One action reveals one frontier cell. It costs
    ///     <c>ceil(distance / 2)</c> scouting, at least 1, where the distance counts
    ///     flights from the player's cell.
    ///     - Moving. One flight per turn, to a neighbouring cell with no other player
    ///     in it, whatever its kind. The flight reveals the cell it lands in.
    ///     Landing in an island cell activates it: its wild islands become the
    ///     cleanup fight at the end of the turn, and every turn after, until they
    ///     are all cleared.
    ///     - Void and settlement cells hold no fight. A settlement has no effect yet.
    /// </summary>
    public static class WorldRules
    {
        public static CellVisibility Visibility(World world, WorldCell cell)
        {
            if (cell.Revealed) return CellVisibility.Revealed;

            foreach (var neighbor in cell.Neighbors)
                if (world.Cells[neighbor].Revealed)
                    return CellVisibility.Frontier;

            return CellVisibility.Fogged;
        }

        public static int ScoutCost(int distance)
        {
            return Math.Max(1, (int)Math.Ceiling(distance / 2.0));
        }

        public static ScoutCheck CheckScout(World world, string fromCellId, string cellId, int scouting)
        {
            var from = world.Get(fromCellId);
            var cell = world.Get(cellId);
            if (from == null || cell == null) return new ScoutCheck(Loc.T("globe.hex_not_found"), 0, -1);

            var distance = WorldGen.DistancesFrom(world.Cells, from.Index)[cell.Index];
            var cost = ScoutCost(distance);
            var visibility = Visibility(world, cell);

            if (visibility == CellVisibility.Revealed) return new ScoutCheck(Loc.T("globe.already_scouted"), cost, distance);

            if (visibility == CellVisibility.Fogged)
                return new ScoutCheck(Loc.T("globe.scout_too_far"), cost, distance);

            if (scouting < cost) return new ScoutCheck(Loc.F("globe.no_scouting", cost), cost, distance);

            return new ScoutCheck(null, cost, distance);
        }

        /// <summary>Why the island cannot fly to the cell, or <c>null</c> when it can.</summary>
        public static string MoveRefusal(World world, string fromCellId, string cellId, bool movedThisTurn)
        {
            var from = world.Get(fromCellId);
            var cell = world.Get(cellId);
            if (from == null || cell == null) return Loc.T("globe.hex_not_found");

            if (cell == from) return Loc.T("globe.already_here");

            if (movedThisTurn) return Loc.T("globe.moved_this_turn");

            if (Array.IndexOf(from.Neighbors, cell.Index) < 0) return Loc.T("globe.only_neighbor");

            if (cell.OwnerId != null) return Loc.T("globe.occupied");

            return null;
        }

        /// <summary>
        ///     The wild islands the cleanup phase fights in this cell. The boss's lair
        ///     stays a fight for every player who has not defeated the boss yet.
        /// </summary>
        public static int PendingIslands(WorldCell cell, Player player)
        {
            if (cell == null || cell.Kind != CellKind.Island || !cell.Activated || cell.Cleared) return 0;

            if (cell.Boss && player != null && player.BossSlain) return 0;

            return cell.IslandCount;
        }

        /// <summary>The free neighbours the island can fly to this turn.</summary>
        public static List<string> ReachableCellIds(World world, string fromCellId, bool movedThisTurn)
        {
            var reachable = new List<string>();
            var from = world.Get(fromCellId);
            if (from == null || movedThisTurn) return reachable;

            foreach (var neighbor in from.Neighbors)
                if (world.Cells[neighbor].OwnerId == null)
                    reachable.Add(world.Cells[neighbor].Id);

            return reachable;
        }
    }
}