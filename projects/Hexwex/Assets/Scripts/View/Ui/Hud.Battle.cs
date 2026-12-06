using System.Collections.Generic;
using System.Linq;
using Hexwex.Core.Battle;
using Hexwex.Core.Battle.Level;
using Hexwex.Core.Battle.Sim;
using Hexwex.Core.Common;
using Hexwex.Core.Localization;
using UnityEngine;
using UnityEngine.UIElements;

namespace Hexwex.View.Ui
{
    public partial class Hud
    {
        /// <summary>
        ///     The battle's numbers change every tick. The game root calls this a few
        ///     times a second; the bottom bar is rebuilt only when what it shows changes,
        ///     so a button is not torn down under a click.
        /// </summary>
        public void RefreshBattle()
        {
            if (_root == null || Session == null || Session.Battle == null || !_game.ShowBattle) return;

            RefreshResources();
            RefreshHexPanel();

            var key = BattleBottomKey(Session.Battle);
            if (key != _battleBottomKey) RefreshBottom();
        }

        private string BattleBottomKey(CleanupSim sim)
        {
            return sim.Status + ":" + _game.SkillArmed + ":" + _game.BattlePaused + ":" + _game.BattleSpeed + ":" +
                   sim.Mana + ":" + Mathf.CeilToInt((float)sim.SkillCooldown);
        }

        /// <summary>The state of the level: the army, the stronghold, every enemy island, the way out.</summary>
        private void RefreshBattlePanel()
        {
            var sim = Session.Battle;
            if (sim == null)
            {
                _hexPanel.style.display = DisplayStyle.None;

                return;
            }

            _hexPanel.style.display = DisplayStyle.Flex;
            Text(Loc.F("hud.battle.title", sim.Tier), "panel-title", _hexPanel);

            var army = El("row", _hexPanel);
            Icon("army", "face-icon", army);
            Text(Loc.F("hud.battle.army", sim.ArmyAlive, sim.Roster.Count, sim.Kills), "panel-text",
                army);

            var stronghold = sim.StrongholdPct;
            var home = El("row", _hexPanel);
            Icon("stronghold", "face-icon", home);
            Text(
                (stronghold >= 0 ? Loc.F("hud.battle.stronghold", stronghold) : "") + Loc.F("hud.battle.structures", sim.StructuresStanding, sim.StructuresAtStart),
                stronghold >= 0 && stronghold < 35 ? "panel-text bad" : "panel-text",
                home);

            foreach (var island in sim.Islands)
            {
                if (island.Side != CleanupSide.Enemy) continue;

                string state;
                var classes = "panel-text";
                switch (island.State)
                {
                    case IslandState.Active:
                        state = Loc.F("hud.battle.island.enemies", sim.GarrisonAlive(island.Index), island.GarrisonTotal);
                        break;
                    case IslandState.Cleared:
                        state = Loc.F("hud.battle.island.cleared", sim.DriftLeft(island));
                        classes = "panel-text good";
                        break;
                    case IslandState.Attached:
                        state = Loc.Count("hud.battle.island.attached", island.Joined);
                        classes = "panel-text good";
                        break;
                    default:
                        state = Loc.T("hud.battle.island.lost");
                        classes = "panel-text bad";
                        break;
                }

                var row = El("row", _hexPanel);
                Icon(island.State == IslandState.Active ? "skeleton" : "check", "face-icon", row);
                Text(Loc.F("hud.battle.island.line", island.Label, state), classes, row);
            }

            // The fog is both the hiding place and the way out.
            var fog = sim.Hidden
                ? Loc.F("hud.battle.fog.hidden", JsMath.Round((1 - sim.ExitProgress) * 100))
                : Loc.T("hud.battle.fog.around");
            Text(fog, sim.Hidden ? "panel-text good" : "panel-text", _hexPanel);
        }

        /// <summary>The battle's bar: the skill, the clock, and how to sail.</summary>
        private void RefreshBattleBottom()
        {
            var sim = Session.Battle;
            if (sim == null) return;

            _battleBottomKey = BattleBottomKey(sim);
            var isRunning = sim.Status == SimStatus.Running;

            var cooldown = Mathf.CeilToInt((float)sim.SkillCooldown);
            var skill = Loc.F("hud.battle.skill", ShatterSkill.HotkeyLabel, ShatterSkill.Label, ShatterSkill.ManaCost) +
                        (cooldown > 0 ? Loc.F("hud.battle.cooldown", cooldown) : "");
            var skillButton = Btn(skill, _game.SkillArmed ? "small-button armed" : "small-button", _game.ToggleSkill,
                _bottom);
            skillButton.tooltip = ShatterSkill.Description;
            skillButton.SetEnabled(isRunning);

            var mana = El("chip", _bottom);
            Icon("mana", "chip-icon", mana);
            Text(sim.Mana.ToString(), "chip-value", mana);

            Text(
                _game.SkillArmed
                    ? Loc.T("hud.battle.hint.skill")
                    : Loc.T("hud.battle.hint.sail"),
                "hint",
                _bottom);

            Btn(_game.BattlePaused ? Loc.T("hud.battle.resume") : Loc.T("hud.battle.pause"), _game.BattlePaused ? "small-button armed" : "small-button",
                _game.ToggleBattlePause, _bottom).SetEnabled(isRunning);
            Btn(Loc.F("hud.battle.speed", _game.BattleSpeed), "small-button", _game.ToggleBattleSpeed, _bottom)
                .SetEnabled(isRunning);
        }

        /// <summary>What the level ended with, and the way on to the next turn.</summary>
        private void AddBattleResult(VisualElement modal, CleanupResult result)
        {
            string title;
            string text;
            switch (result.Outcome)
            {
                case CleanupOutcome.Won:
                    title = Loc.T("battle.result.won.title");
                    text = Loc.T("battle.result.won.text");
                    break;
                case CleanupOutcome.Lost:
                    title = Loc.T("battle.result.lost.title");
                    text = Loc.T("battle.result.lost.text");
                    break;
                case CleanupOutcome.Retreated:
                    title = Loc.T("battle.result.retreated.title");
                    text = Loc.T("battle.result.retreated.text");
                    break;
                default:
                    title = Loc.T("battle.result.empty.title");
                    text = Loc.T("battle.result.empty.text");
                    break;
            }

            Text(title, result.Outcome == CleanupOutcome.Lost ? "modal-title bad" : "modal-title good", modal);
            Text(text, "panel-text", modal);

            if (result.TotalIslands > 0)
                Text(
                    Loc.F("battle.result.summary", result.AttachedIslands, result.TotalIslands, result.Kills, result.Annexed.Count),
                    "panel-subtitle", modal);

            if (result.Razed > 0 || result.Structures.Exists(entry => entry.Hp < entry.StartHp))
            {
                Text(
                    Loc.F("battle.result.damage", result.Razed, result.Structures.Count(entry => entry.Hp > 0 && entry.Hp < entry.MaxHp)), "panel-text bad", modal);
                Text(
                    Loc.T("battle.result.repair"),
                    "panel-text", modal);
            }

            var land = new List<string>();
            if (result.DestroyedHexIds.Count > 0) land.Add(Loc.F("battle.result.hexes_lost", result.DestroyedHexIds.Count));

            if (result.ManaSpent > 0) land.Add(Loc.F("battle.result.mana_spent", result.ManaSpent));

            if (land.Count > 0) Text(Loc.F("battle.result.land", string.Join(Loc.T("common.list_separator"), land)), "panel-text", modal);

            Text(Loc.F("battle.result.survivors", result.Survivors.Count, DescribeUnits(result.Survivors)), "panel-text good", modal);
            if (result.Lost.Count > 0)
                Text(
                    Loc.F("battle.result.fallen", result.Lost.Count, DescribeUnits(result.Lost), result.Lost.Sum(unit => unit.Upkeep)), "panel-text bad", modal);

            Btn(Loc.T("battle.result.next_turn"), "end-button", _game.EndPhase, modal);
        }

        private static string DescribeUnits(List<Unit> units)
        {
            if (units.Count == 0) return "";

            return Loc.F("battle.result.units", string.Join(Loc.T("common.list_separator"),
                units.GroupBy(unit => unit.Label).Select(group => Loc.F("battle.result.unit_count", group.Key, group.Count()))));
        }
    }
}