using System.Collections.Generic;
using System.Linq;
using Hexwex.Core.Battle;
using Hexwex.Core.Battle.Level;
using Hexwex.Core.Battle.Sim;
using Hexwex.Core.Common;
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
            Text("Зачистка · уровень " + sim.Tier, "panel-title", _hexPanel);

            var army = El("row", _hexPanel);
            Icon("army", "face-icon", army);
            Text("Армия: " + sim.ArmyAlive + " / " + sim.Roster.Count + " · убито врагов: " + sim.Kills, "panel-text",
                army);

            var stronghold = sim.StrongholdPct;
            var home = El("row", _hexPanel);
            Icon("stronghold", "face-icon", home);
            Text(
                (stronghold >= 0 ? "Твердыня: " + stronghold + "% · " : "") + "построек: " + sim.StructuresStanding +
                " / " + sim.StructuresAtStart,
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
                        state = "врагов: " + sim.GarrisonAlive(island.Index) + " / " + island.GarrisonTotal;
                        break;
                    case IslandState.Cleared:
                        state = "зачищен — пристыкуйтесь, уплывёт через " + sim.DriftLeft(island) + " с";
                        classes = "panel-text good";
                        break;
                    case IslandState.Attached:
                        state = "присоединён: +" + island.Joined + " гексов";
                        classes = "panel-text good";
                        break;
                    default:
                        state = "потерян";
                        classes = "panel-text bad";
                        break;
                }

                var row = El("row", _hexPanel);
                Icon(island.State == IslandState.Active ? "skeleton" : "check", "face-icon", row);
                Text(island.Label + " · " + state, classes, row);
            }

            // The fog is both the hiding place and the way out.
            var fog = sim.Hidden
                ? "Остров в тумане: враг его не видит. До ухода из боя: " + JsMath.Round((1 - sim.ExitProgress) * 100) +
                  "%"
                : "Вокруг туман: в нём можно укрыться, а пройдя его насквозь — уйти из боя";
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
            var skill = ShatterSkill.HotkeyLabel + " · " + ShatterSkill.Label + " (" + ShatterSkill.ManaCost +
                        " маны)" + (cooldown > 0 ? " · " + cooldown + " с" : "");
            var skillButton = Btn(skill, _game.SkillArmed ? "small-button armed" : "small-button", _game.ToggleSkill,
                _bottom);
            skillButton.tooltip = ShatterSkill.Description;
            skillButton.SetEnabled(isRunning);

            var mana = El("chip", _bottom);
            Icon("mana", "chip-icon", mana);
            Text(sim.Mana.ToString(), "chip-value", mana);

            Text(
                _game.SkillArmed
                    ? "Кликните по гексу, который нужно разрушить. Esc — отмена."
                    : "WASD — вести остров. Сойдитесь с островом врага бортом: войска перейдут сами. Туман вокруг скроет остров от врага, а пройдя его насквозь, вы уйдёте из боя.",
                "hint",
                _bottom);

            Btn(_game.BattlePaused ? "Продолжить" : "Пауза", _game.BattlePaused ? "small-button armed" : "small-button",
                _game.ToggleBattlePause, _bottom).SetEnabled(isRunning);
            Btn("Скорость ×" + _game.BattleSpeed, "small-button", _game.ToggleBattleSpeed, _bottom)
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
                    title = "Уровень зачищен";
                    text =
                        "Все вражеские острова зачищены. Пристыкованные острова стали частью вашего острова — ровно так, как вы их пристыковали.";
                    break;
                case CleanupOutcome.Lost:
                    title = "Остров пал";
                    text =
                        "Разрушена последняя постройка. Твердыня лежит в руинах и не приносит дохода, пока её не отстроят. Острова, пристыкованные в этом бою, откалываются и уходят, острова врага остаются в клетке.";
                    break;
                case CleanupOutcome.Retreated:
                    title = "Отступление";
                    text =
                        "Остров ушёл в туман. Пристыкованные острова остаются вашими, остальные ждут следующего хода. Кто стоял на чужих островах, остался там.";
                    break;
                default:
                    title = "Море спокойно";
                    text = "В этой клетке нет вражеских островов.";
                    break;
            }

            Text(title, result.Outcome == CleanupOutcome.Lost ? "modal-title bad" : "modal-title good", modal);
            Text(text, "panel-text", modal);

            if (result.TotalIslands > 0)
                Text(
                    "Присоединено островов: " + result.AttachedIslands + " / " + result.TotalIslands +
                    " · врагов убито: " + result.Kills + " · гексов к острову: +" + result.Annexed.Count,
                    "panel-subtitle", modal);

            if (result.Razed > 0 || result.Structures.Exists(entry => entry.Hp < entry.StartHp))
            {
                Text(
                    "Разрушено построек: " + result.Razed + " · повреждено: " +
                    result.Structures.Count(entry => entry.Hp > 0 && entry.Hp < entry.MaxHp), "panel-text bad", modal);
                Text(
                    "Разрушенные постройки исчезают с гексов. Повреждённые чинятся сами: +25% прочности в конце каждого хода.",
                    "panel-text", modal);
            }

            var land = new List<string>();
            if (result.DestroyedHexIds.Count > 0) land.Add("своих гексов разрушено: " + result.DestroyedHexIds.Count);

            if (result.ManaSpent > 0) land.Add("потрачено маны: " + result.ManaSpent);

            if (land.Count > 0) Text("Земля и мана — " + string.Join(", ", land), "panel-text", modal);

            Text("Вернулись: " + result.Survivors.Count + DescribeUnits(result.Survivors), "panel-text good", modal);
            if (result.Lost.Count > 0)
                Text(
                    "Погибли: " + result.Lost.Count + DescribeUnits(result.Lost) + " · людей: −" +
                    result.Lost.Sum(unit => unit.Upkeep), "panel-text bad", modal);

            Btn("Следующий ход", "end-button", _game.EndPhase, modal);
        }

        private static string DescribeUnits(List<Unit> units)
        {
            if (units.Count == 0) return "";

            return " — " + string.Join(", ",
                units.GroupBy(unit => unit.Label).Select(group => group.Key + " ×" + group.Count()));
        }
    }
}