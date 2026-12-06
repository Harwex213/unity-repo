using System.Collections.Generic;
using System.Linq;
using Hexwex.Core.Catalog;
using Hexwex.Core.Economy;
using Hexwex.Core.Localization;
using Hexwex.Core.Model;
using UnityEngine;

namespace Hexwex.View.Root
{
    public partial class GameRoot
    {
        public void EndPhase()
        {
            if (Collecting) return;

            // "Собрать" plays the collection first; the phase ends when the last mote has landed.
            if (Session.IsTaxOpen && !_collected && !ShowWorld && !ShowBattle)
            {
                StartCollection();

                return;
            }

            _collected = false;
            var before = Session.Phase;

            // Every phase starts on the player's own island.
            SetViewedPlayer(null);

            ClearModes();
            Session.EndPhase();

            if (before == Phase.Tax && Session.LastPayouts != null)
            {
                PendingSpin = Session.LastSlotSpin;
                hud.ShowNotice(DescribePayouts(Session.LastPayouts));
            }

            if (before == Phase.Build && Session.IsTaxOpen) StartReveal();

            // The scout phase happens on the global map, and the turn starts on the island.
            if (before == Phase.Tax && Session.Phase == Phase.Scout)
            {
                SelectedCellId = Session.Human.CellId;
                SetWorldShown(true);
            }

            if (before == Phase.Scout)
            {
                PendingTrail = Session.LastTrailEvent;
                SetWorldShown(false);

                // Wild islands in the cell: the clear phase is a battle on its own level.
                if (Session.Phase == Phase.Clear && Session.Battle != null) SetBattleShown(true);
            }

            if (before == Phase.Clear && Session.Battle == null) SetBattleShown(false);

            // The tax phase and the end screen belong to the island.
            if (ShowWorld && !CanSwitchPage) SetWorldShown(false);

            Redraw();
        }

        /// <summary>
        ///     The collection as the player sees it: the payouts fly to the HUD, and only
        ///     then does the session pay them and move on. The payouts are read from the
        ///     plan ahead of time; nothing is paid twice.
        /// </summary>
        private void StartCollection()
        {
            var plan = Session.HumanTaxPlan;
            SetViewedPlayer(null);
            ClearModes();
            StopReveal();
            Collecting = true;
            // The motes aim at the HUD as it is laid out now; the redraw after it would move nothing, but its new elements have no place yet.
            hud.StartCollection(plan.Payouts(Session.Human, Session.Effects), () =>
            {
                Collecting = false;
                _collected = true;
                EndPhase();
            });
            Redraw();
        }

        /// <summary>
        ///     The production reveal at the start of the tax phase. Every building with
        ///     a die plays a short pulse, and its rolled payout pops up above it. The
        ///     buildings go top to bottom, ties left to right, each starting a little
        ///     after the one before, so the pulses overlap like an avalanche.
        /// </summary>
        private void StartReveal()
        {
            _revealDelays.Clear();
            var plan = Session.HumanTaxPlan;
            if (plan == null) return;

            var hexes = new List<HexTile>();
            foreach (var roll in plan.Rolls)
            {
                var hex = Session.Human.FindHex(roll.HexId);
                if (hex != null) hexes.Add(hex);
            }

            // On the prototype's plane y grows with r, and x with q + r / 2.
            var ordered = hexes.OrderBy(hex => hex.R).ThenBy(hex => hex.Q + hex.R * 0.5).ToList();
            for (var index = 0; index < ordered.Count; index += 1)
                _revealDelays[ordered[index].Id] = index * RevealStagger;

            _revealStart = Time.unscaledTime;
        }

        private void StopReveal()
        {
            foreach (var hexId in _revealDelays.Keys) islandView.Pulse(hexId, 1f);

            _revealDelays.Clear();
        }

        /// <summary>The pulses of the reveal, frame by frame. The reveal ends with its last pulse.</summary>
        private void UpdateReveal()
        {
            if (_revealDelays.Count == 0) return;

            var elapsed = Time.unscaledTime - _revealStart;
            var longest = 0f;
            foreach (var entry in _revealDelays)
            {
                islandView.Pulse(entry.Key, (elapsed - entry.Value) / PulseSeconds);
                longest = Mathf.Max(longest, entry.Value);
            }

            if (elapsed > longest + PulseSeconds + PlateAtSeconds + 0.4f) StopReveal();
        }

        /// <summary>
        ///     Seconds since the plate of a hex popped in the reveal. Negative while the
        ///     plate still waits its turn; large when no reveal is playing.
        /// </summary>
        public float PlateAge(string hexId)
        {
            return _revealDelays.TryGetValue(hexId, out var delay)
                ? Time.unscaledTime - _revealStart - delay - PlateAtSeconds
                : 1000f;
        }

        public void DismissSpin()
        {
            PendingSpin = null;
            Redraw();
        }

        public void DismissTrail()
        {
            PendingTrail = null;
            Redraw();
        }

        private static string DescribePayouts(List<TaxPayout> payouts)
        {
            var parts = payouts
                .Where(payout => payout.Amount > 0)
                .GroupBy(payout => payout.Resource)
                .Select(group => Loc.F("tax.payout", group.Sum(payout => payout.Amount), ResourceTable.Get(group.Key).Label));
            var text = string.Join(Loc.T("common.list_separator"), parts);

            return text.Length > 0 ? Loc.F("tax.collected", text) : Loc.T("tax.nothing_collected");
        }
    }
}