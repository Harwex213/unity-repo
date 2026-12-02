using System.Collections.Generic;
using Hexwex.Core.Catalog;
using Hexwex.Core.Economy;
using Hexwex.Core.Economy.Slot;
using Hexwex.Core.Island;

namespace Hexwex.Core.Session
{
    public partial class GameSession
    {
        /// <summary>
        ///     Makes a face the one the building pays. Nothing is paid and no power
        ///     leaves the pool here: the plan remembers the choice until the phase ends.
        /// </summary>
        public bool PickTaxFace(string hexId, int faceIndex)
        {
            var plan = HumanTaxPlan;
            if (!IsTaxOpen || plan == null) return false;

            // A pick of the face already chosen changes nothing.
            if (plan.FindRoll(hexId)?.ChosenIndex == faceIndex) return true;

            var refusal = plan.PickRefusal(Human, hexId, faceIndex);
            if (refusal != null) return Refuse(refusal);

            plan.Pick(hexId, faceIndex);
            RaiseChanged();

            return true;
        }

        /// <summary>
        ///     Opens the phase: every player's dice are rolled, and every bot makes its
        ///     picks at once.
        /// </summary>
        private void StartTaxPhase()
        {
            LastPayouts = null;
            LastSlotSpin = null;
            TaxPlans = new List<TaxPlan>();

            // The bots put their idle people to work before the dice roll.
            foreach (var rival in Players)
                if (!rival.IsHuman)
                    Population.AutoStaff(rival);

            foreach (var player in Players)
            {
                var plan = TaxPlan.Roll(player, Turn, Nickname);
                if (!player.IsHuman) plan.ApplyBotPicks(player, TechEffects.None);

                TaxPlans.Add(plan);
            }
        }

        /// <summary>Every plan is paid, then every toxicity slot spins. A rival's spin is silent.</summary>
        private void CollectTaxes()
        {
            if (TaxPlans == null) return;

            foreach (var rival in ActiveRivals())
            {
                var plan = TaxPlans.Find(candidate => candidate.PlayerId == rival.Id);
                if (plan != null)
                {
                    plan.Collect(rival, TechEffects.None);
                    ToxicSlot.Roll(rival, Turn, Nickname);
                }
            }

            var human = Human;
            var humanPlan = HumanTaxPlan;
            if (humanPlan != null)
            {
                LastPayouts = humanPlan.Collect(human, Effects);
                LastSlotSpin = ToxicSlot.Roll(human, Turn, Nickname);
            }

            TaxPlans = null;
        }
    }
}