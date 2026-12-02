using Hexwex.Core.Battle.Level;
using Hexwex.Core.Battle.Sim;
using Hexwex.View.Cameras;
using Hexwex.View.Island;
using UnityEngine;
using UnityEngine.InputSystem;

namespace Hexwex.View.Root
{
    public partial class GameRoot
    {
        /// <summary>Arms the battle's skill for a target hex, or drops it when it is armed already.</summary>
        public void ToggleSkill()
        {
            var sim = Session.Battle;
            if (sim == null) return;

            if (SkillArmed)
            {
                SkillArmed = false;
                hud.Refresh();

                return;
            }

            var refusal = sim.SkillRefusal();
            if (refusal != null)
            {
                hud.ShowNotice(refusal);

                return;
            }

            SkillArmed = true;
            hud.Refresh();
        }

        public void ToggleBattlePause()
        {
            BattlePaused = !BattlePaused;
            hud.Refresh();
        }

        public void ToggleBattleSpeed()
        {
            BattleSpeed = BattleSpeed == 1 ? 2 : 1;
            hud.Refresh();
        }

        /// <summary>
        ///     Swaps the island for the battle level and back. In battle the camera
        ///     follows the player's island, and WASD steers the island instead of the camera.
        /// </summary>
        private void SetBattleShown(bool show)
        {
            if (show == ShowBattle) return;

            ShowBattle = show;
            SkillArmed = false;
            BattlePaused = false;
            BattleSpeed = 1;
            _accumulator = 0f;

            if (show)
            {
                _homeOrbit = cameraRig.Current;
                battleView.Bind(Session.Battle, Props.Hex(Session.Human.Color));
                var center = battleView.PlayerCenter(1f);
                cameraRig.Current = new CameraRig.Orbit
                {
                    Target = center,
                    Distance = 30f,
                    Yaw = 0f,
                    Pitch = 58f,
                    MinDistance = 8f,
                    MaxDistance = 90f,
                    PanLimit = 100000f,
                    MinPitch = 25f,
                    MaxPitch = 88f
                };
                cameraRig.Follow = center;
            }
            else
            {
                cameraRig.Follow = null;
                battleView.Clear();
                if (_homeOrbit.HasValue) cameraRig.Current = _homeOrbit.Value;
            }

            ApplyPages();
        }

        /// <summary>
        ///     One frame of the battle: the helm, whole ticks of the sim from an
        ///     accumulator, the skill's target, and the picture between the last two ticks.
        /// </summary>
        private void UpdateBattle(Mouse mouse, Vector2 pointer, bool overUi)
        {
            var sim = Session.Battle;
            if (sim == null) return;

            var keyboard = Keyboard.current;
            var isRunning = sim.Status == SimStatus.Running;

            if (keyboard != null && isRunning)
            {
                // The helm follows the view: W sails away from the camera.
                var right = (keyboard.dKey.isPressed ? 1f : 0f) - (keyboard.aKey.isPressed ? 1f : 0f);
                var ahead = (keyboard.wKey.isPressed ? 1f : 0f) - (keyboard.sKey.isPressed ? 1f : 0f);
                var heading = Quaternion.Euler(0f, cameraRig.Yaw, 0f) * new Vector3(right, 0f, ahead);
                // The sim's plane has y down: world z is its -y.
                sim.SetInput(heading.x, -heading.z);

                if (keyboard.qKey.wasPressedThisFrame) ToggleSkill();

                if (keyboard.spaceKey.wasPressedThisFrame) ToggleBattlePause();

                if (keyboard.escapeKey.wasPressedThisFrame && SkillArmed)
                {
                    SkillArmed = false;
                    hud.Refresh();
                }
            }

            // A modal over the battle holds the clock.
            var isHeld = BattlePaused || PendingSpin != null || PendingTrail != null;
            if (isRunning && !isHeld)
            {
                _accumulator += Mathf.Min(Time.unscaledDeltaTime, 0.1f) * BattleSpeed;
                var ticks = Mathf.Min(MaxTicksPerFrame, Mathf.FloorToInt(_accumulator / (float)CleanupSim.TickSeconds));
                _accumulator -= ticks * (float)CleanupSim.TickSeconds;
                _accumulator = Mathf.Min(_accumulator, (float)CleanupSim.TickSeconds);
                Session.StepBattle(ticks);
                AnnounceBattleEvents(sim);
            }
            else if (!isRunning)
            {
                // The level has ended: the session takes its result.
                Session.StepBattle(0);
            }

            if (sim.Status != SimStatus.Running) SkillArmed = false;

            if (SkillArmed && !overUi &&
                battleView.Pick(worldCamera.ScreenPointToRay(pointer), out var island, out var hex))
            {
                battleView.SetTarget(island, hex);
                if (mouse.leftButton.wasPressedThisFrame && Session.CastShatter(island, hex))
                {
                    SkillArmed = false;
                    battleView.SetTarget(-1, -1);
                    hud.Refresh();
                }
            }
            else
            {
                battleView.SetTarget(-1, -1);
            }

            var alpha = sim.Status == SimStatus.Running
                ? Mathf.Clamp01(_accumulator / (float)CleanupSim.TickSeconds)
                : 1f;
            cameraRig.Follow = battleView.PlayerCenter(alpha);
            battleView.Draw(alpha, worldCamera);

            if (Time.unscaledTime >= _nextBattleHud)
            {
                _nextBattleHud = Time.unscaledTime + 0.2f;
                hud.RefreshBattle();
            }
        }

        /// <summary>What happened to the enemy islands since the last frame, as notices.</summary>
        private void AnnounceBattleEvents(CleanupSim sim)
        {
            foreach (var simEvent in sim.DrainEvents())
                switch (simEvent.Type)
                {
                    case SimEventType.Cleared:
                        hud.ShowNotice(sim.Islands[simEvent.Island].Label +
                                       " зачищен: пристыкуйтесь к нему, пока он не уплыл");
                        break;
                    case SimEventType.Attached:
                        hud.ShowNotice(sim.Islands[simEvent.Island].Label + " присоединён: +" + simEvent.Joined +
                                       " гексов");
                        break;
                    case SimEventType.Lost:
                        hud.ShowNotice(sim.Islands[simEvent.Island].Label + " потерян");
                        break;
                    case SimEventType.Hit:
                        // Red over the player's own, pale over the enemy's.
                        hud.SpawnFloater(battleView.EffectPoint(simEvent.X, simEvent.Y, 0.9f), "−" + simEvent.Amount,
                            simEvent.Side == CleanupSide.Player);
                        break;
                    case SimEventType.Hid:
                        hud.ShowNotice("Остров скрылся в тумане: враг его не видит");
                        break;
                    case SimEventType.Showed:
                        hud.ShowNotice("Остров вышел из тумана");
                        break;
                    case SimEventType.Death:
                    case SimEventType.Razed:
                    case SimEventType.Crumble:
                    case SimEventType.Ferry:
                        battleView.PlayEffect(simEvent);
                        break;
                }
        }
    }
}