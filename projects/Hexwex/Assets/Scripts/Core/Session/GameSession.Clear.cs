using System;
using System.Collections.Generic;
using Hexwex.Core.Battle;
using Hexwex.Core.Battle.Level;
using Hexwex.Core.Battle.Sim;
using Hexwex.Core.Catalog;
using Hexwex.Core.Common;
using Hexwex.Core.Globe;
using Hexwex.Core.Island;
using Hexwex.Core.Localization;
using Hexwex.Core.Model;

namespace Hexwex.Core.Session
{
    public partial class GameSession
    {
        /// <summary>Builds the level from the cell the island is over and levies the army.</summary>
        private void EnterClearing()
        {
            var player = Human;
            var cell = World.Get(player.CellId);
            var rng = Rng.FromText(Nickname + ":cleanup:" + Turn);
            // Only the people in the army go to battle. The idle and the workers stay home.
            // Every soldier is a militiaman: the stronghold recruits nothing else.
            var roster = Units.BuildRoster(player.Army);
            var level = CleanupLevel.Create(
                new LevelSetup
                {
                    Player = player,
                    Turn = Turn,
                    IslandCount = WorldRules.PendingIslands(cell, player),
                    CellBiome = cell.Biome,
                    ToxicTrail = cell.ToxicTrail,
                    Roster = roster,
                    Boss = cell.Boss
                },
                rng);

            BattleResult = null;
            Battle = CleanupSim.Create(level, Rng.HashSeed(Nickname + ":cleanup-sim:" + Turn));
        }

        /// <summary>
        ///     Runs whole ticks of the battle. The view owns the frame loop and asks for
        ///     them. The result is taken the moment the level ends.
        /// </summary>
        public void StepBattle(int ticks)
        {
            if (Battle == null) return;

            for (var index = 0; index < ticks && Battle.Status == SimStatus.Running; index += 1) Battle.Step();

            if (Battle.Status != SimStatus.Running && BattleResult == null)
            {
                BattleResult = Battle.Result();
                RaiseChanged();
            }
        }

        /// <summary>Casts the battle's skill at a hex. A refused cast says why.</summary>
        public bool CastShatter(int islandIndex, int hexIndex)
        {
            if (Battle == null) return false;

            var refusal = Battle.CastShatter(islandIndex, hexIndex);

            return refusal == null || Refuse(refusal);
        }

        /// <summary>
        ///     Hands the result back to the island. The dead cost their people, the
        ///     battle's damage stays on the buildings, the annexed hexes join the rim
        ///     with the toxicity they carried, and the cell keeps only the islands that
        ///     still stand. Returns the strongholds ruined in this battle, which skip
        ///     this turn's repair.
        /// </summary>
        private HashSet<string> FinishClearing()
        {
            var ruinedNow = new HashSet<string>();
            if (Battle == null) return ruinedNow;

            Battle.Retreat();
            var result = BattleResult ?? Battle.Result();
            var player = Human;

            // A razed building leaves an empty hex; a razed stronghold stays as ruins at 0 hp.
            foreach (var entry in result.Structures)
            {
                var hex = player.FindHex(entry.HexId);
                if (hex == null || !StructureHp.TryGet(player, hex, out var kind, out _, out _)) continue;

                if (entry.Hp <= 0 && kind != StructureKind.Stronghold)
                {
                    hex.Building = null;
                    hex.DamagedKind = null;
                    hex.DamagedHp = 0;

                    continue;
                }

                if (entry.Hp <= 0 && entry.StartHp > 0) ruinedNow.Add(hex.Id);

                StructureHp.Set(hex, kind, entry.Hp);
            }

            // Hexes destroyed in battle leave the island.
            player.Hexes.RemoveAll(hex => result.DestroyedHexIds.Contains(hex.Id));

            // The islands that joined in battle keep their exact battle coordinates.
            CleanupLevel.JoinAnnexed(player, result.Annexed);

            var peopleLost = 0;
            foreach (var unit in result.Lost) peopleLost += unit.Upkeep;

            // The fallen leave the army and the population; the survivors stay in the army.
            Population.LoseSoldiers(player, peopleLost);
            player.Resources[ResourceId.Mana] = Math.Max(0, player.Resources[ResourceId.Mana] - result.ManaSpent);

            var cell = World.Get(player.CellId);

            // The lair never clears: the boss waits for every other player. Its
            // defeat gives this player the trophy technology instead.
            if (cell != null && cell.Boss)
            {
                if (result.TotalIslands > 0 && result.ClearedIslands >= result.TotalIslands)
                {
                    if (!player.BossSlain)
                    {
                        player.BossSlain = true;
                        player.Techs += 1;
                    }

                    if (!Researched.Contains(Techs.BossTechId)) Researched.Add(Techs.BossTechId);

                    Notice?.Invoke(Loc.F("session.boss_slain", Buildings.Get(BuildingId.Converter).Label));
                }
            }
            else if (cell != null && cell.Kind == CellKind.Island && result.TotalIslands > 0)
            {
                var standing = result.TotalIslands - result.ClearedIslands;
                cell.IslandCount = standing;
                cell.Cleared = standing == 0;
            }

            LastBattleResult = result;
            Battle = null;
            BattleResult = null;

            return ruinedNow;
        }
    }
}