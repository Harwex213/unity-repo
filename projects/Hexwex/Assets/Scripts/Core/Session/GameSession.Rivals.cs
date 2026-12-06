using System.Collections.Generic;
using Hexwex.Core.Catalog;
using Hexwex.Core.Common;
using Hexwex.Core.Localization;
using Hexwex.Core.Model;

namespace Hexwex.Core.Session
{
    public partial class GameSession
    {
        /// <summary>The scout phase of a rival: one flight toward the lair, once the hunt has started.</summary>
        private void PlayRivalScout(Player rival)
        {
            var lair = World.BossCell;
            var here = World.Get(rival.CellId);
            if (lair == null || here == null || Turn < RivalAi.HuntStartTurn) return;

            // A rival with the trophy leaves the lair free for the others. Before
            // that, it flies toward the lair. The lair may be taken by another
            // island; the rival then waits.
            string nextId = null;
            if (!rival.BossSlain)
                nextId = RivalAi.StepToward(World, rival.CellId, lair.Id);
            else if (here == lair)
                foreach (var neighbor in here.Neighbors)
                    if (World.Cells[neighbor].OwnerId == null)
                    {
                        nextId = World.Cells[neighbor].Id;

                        break;
                    }

            if (nextId == null) return;

            here.OwnerId = null;
            World.Get(nextId).OwnerId = rival.Id;
            rival.CellId = nextId;
        }

        /// <summary>The clearing phase of a rival: one in the lair fights the boss.</summary>
        private void PlayRivalClear(Player rival)
        {
            var lair = World.BossCell;
            if (lair == null || rival.BossSlain || rival.CellId != lair.Id) return;

            RivalAi.FightBoss(rival, Rng.FromText(Nickname + ":boss:" + Turn + ":" + rival.Id));
            if (rival.BossSlain) Notice?.Invoke(Loc.F("session.rival_slew_boss", rival.Nickname));
        }

        /// <summary>The build phase of a rival: one with the trophy builds the converter once it can pay.</summary>
        private void PlayRivalBuild(Player rival)
        {
            if (!rival.BossSlain || Buildings.HasConverter(rival)) return;

            // The rivals have no technologies of their own, so no discount either.
            var converter = Buildings.Get(BuildingId.Converter);
            if (!Buildings.CanAfford(rival.Resources, converter, 0)) return;

            var hex = rival.FindHex(RivalAi.PickConverterHex(rival));
            if (hex == null) return;

            Pay(rival, Buildings.EffectiveCost(converter, 0));
            hex.DamagedKind = null;
            hex.DamagedHp = 0;
            hex.Building = converter.Id;
            Notice?.Invoke(Loc.F("session.rival_builds", rival.Nickname, converter.Label));
        }

        private IEnumerable<Player> ActiveRivals()
        {
            foreach (var player in Players)
                if (!player.IsHuman && !player.Eliminated)
                    yield return player;
        }
    }
}