using System;
using System.Collections.Generic;
using System.Linq;
using Hexwex.Core.Catalog;
using Hexwex.Core.Common;
using Hexwex.Core.Economy.Slot;
using Hexwex.Core.Island;
using Hexwex.Core.Localization;
using Hexwex.Core.Model;

namespace Hexwex.Core.Economy
{
    /// <summary>
    ///     The interactive tax phase (<c>core/tax-plan.ts</c>). At the start of the
    ///     phase every die on an island is rolled once, and the rolls are kept in a
    ///     plan. While the phase lasts the player may spend power to swap a rolled
    ///     face for another face of the same die: 1 power for a base face, 2 for the
    ///     biome face, and going back to the rolled face is free. Nothing is paid
    ///     until the phase ends.
    /// </summary>
    public sealed class TaxPlan
    {
        public const int PowerFaceCost = 1;
        public const int PowerBiomeFaceCost = 2;

        /// <summary>For a bot: one percent of hex toxicity is worth a quarter of a resource.</summary>
        private const double BotToxicityWeight = 0.25;

        public string PlayerId;
        public List<TaxRoll> Rolls = new();
        public int Turn;

        /// <summary>
        ///     Rolls every die on the island once. The rolls are seeded by the world
        ///     seed, the turn and the player, so a turn always rolls the same.
        /// </summary>
        public static TaxPlan Roll(Player player, int turn, string seed)
        {
            var rng = Rng.FromText(seed + ":tax:" + turn + ":" + player.Id);
            var plan = new TaxPlan { PlayerId = player.Id, Turn = turn };

            for (var index = 0; index < player.Hexes.Count; index += 1)
            {
                var hex = player.Hexes[index];
                var die = HexDie.On(player, hex);
                var dieKey = StructureHp.KindOn(player, hex);
                // A building without its workers stands still: no roll, no yield, no toxicity.
                if (die == null || !dieKey.HasValue || die.Faces.Length == 0 || !Population.IsStaffed(hex)) continue;

                var rolledIndex = rng.RandomInt(0, die.Faces.Length - 1);

                plan.Rolls.Add(new TaxRoll
                {
                    HexId = hex.Id,
                    DieKey = dieKey.Value,
                    Faces = die.Faces,
                    BiomeFaceIndex = die.BiomeFaceIndex,
                    RolledIndex = rolledIndex,
                    ChosenIndex = rolledIndex
                });
            }

            return plan;
        }

        public TaxRoll FindRoll(string hexId)
        {
            return Rolls.Find(roll => roll.HexId == hexId);
        }

        /// <summary>The power a face costs against the roll. The rolled face is always free.</summary>
        public static int PickCost(TaxRoll roll, int index)
        {
            if (index == roll.RolledIndex) return 0;

            return index == roll.BiomeFaceIndex ? PowerBiomeFaceCost : PowerFaceCost;
        }

        public int PowerSpent()
        {
            return Rolls.Sum(roll => PickCost(roll, roll.ChosenIndex));
        }

        /// <summary>The power still free to spend, after the choices already in the plan.</summary>
        public int PowerLeft(Player player)
        {
            return player.Resources[ResourceId.Power] - PowerSpent();
        }

        /// <summary>
        ///     Whether the face at <paramref name="index" /> can become the paid face of
        ///     the die on the hex. Returns <c>null</c> when it can, or the reason why
        ///     not. The power already spent on this building counts as free, because a
        ///     new pick refunds it.
        /// </summary>
        public string PickRefusal(Player player, string hexId, int index)
        {
            var roll = FindRoll(hexId);
            var hex = player.FindHex(hexId);
            if (roll == null || hex == null || index < 0 || index >= roll.Faces.Length)
                return Loc.T("tax.nothing_to_roll");

            if (index == roll.ChosenIndex || index == roll.RolledIndex) return null;

            if (Tax.IsDead(hex)) return Loc.F("tax.hex_dead", Tax.DeadToxicityPct);

            if (roll.Faces[index].Resource == ResourceId.Food && Tax.IsFoodBlocked(hex))
                return Loc.T("tax.no_food_toxic");

            var cost = PickCost(roll, index);
            var available = PowerLeft(player) + PickCost(roll, roll.ChosenIndex);
            if (available < cost) return Loc.F("tax.no_power", cost, Math.Max(0, available));

            return null;
        }

        /// <summary>Makes one die pay another face. The caller checks the refusal.</summary>
        public void Pick(string hexId, int index)
        {
            var roll = FindRoll(hexId);
            if (roll != null) roll.ChosenIndex = index;
        }

        /// <summary>
        ///     Everything the plan pays, hex by hex, with the stronghold's power income
        ///     as its own line, then what the modules of the buildings pay. A roll whose die
        ///     is gone or changed pays nothing.
        /// </summary>
        public List<TaxPayout> Payouts(Player player, TechEffects effects)
        {
            var payouts = new List<TaxPayout>();
            // The central converter turns the toxicity of every building of its owner off.
            var isConverted = Buildings.HasConverter(player);

            for (var index = 0; index < Rolls.Count; index += 1)
            {
                var roll = Rolls[index];
                var hex = player.FindHex(roll.HexId);
                if (hex == null || StructureHp.KindOn(player, hex) != roll.DieKey) continue;

                var face = roll.Faces[roll.ChosenIndex];
                Tax.FacePayout(face, hex, effects, out var amount, out var toxicity,
                    ModuleRules.SynergyOn(player, hex));
                payouts.Add(new TaxPayout(hex.Id, face.Resource, amount, isConverted ? 0 : toxicity));

                if (roll.DieKey == StructureKind.Stronghold)
                    foreach (var item in Stronghold.AlwaysYields)
                        payouts.Add(new TaxPayout(hex.Id, item.Resource, item.Amount, 0));
            }

            foreach (var hex in player.Hexes) AddModulePayouts(payouts, hex, effects, isConverted);

            return payouts;
        }

        /// <summary>
        ///     The income and the contamination of the modules on a hex. No die is rolled, so
        ///     irrigation adds nothing, but the hex's toxicity takes its cut as from any yield.
        /// </summary>
        private static void AddModulePayouts(List<TaxPayout> payouts, HexTile hex, TechEffects effects, bool isConverted)
        {
            foreach (var module in ModuleRules.Working(hex))
            {
                foreach (var item in module.Income)
                    payouts.Add(new TaxPayout(hex.Id, item.Resource,
                        Tax.EffectiveYield(new Face(item.Resource, item.Amount, 0), hex), 0));

                if (module.Contamination == 0 || isConverted) continue;

                // Poison alone: a line that pays zero of anything.
                Tax.FacePayout(new Face(ResourceId.Mad, 0, module.Contamination), hex, effects, out _, out var toxicity);
                payouts.Add(new TaxPayout(hex.Id, ResourceId.Mad, 0, toxicity));
            }
        }

        /// <summary>
        ///     Pays one payout line: the yield joins the pool, the hex gets dirtier, and
        ///     the same percent fills the island's meter.
        /// </summary>
        public static void ApplyPayout(Player player, TaxPayout payout)
        {
            player.Resources[payout.Resource] += payout.Amount;

            if (payout.Toxicity == 0) return;

            var hex = player.FindHex(payout.HexId);
            if (hex != null) hex.Toxicity = Math.Min(Tax.DeadToxicityPct, hex.Toxicity + payout.Toxicity);

            ToxicSlot.AddMeterGain(player, payout.Toxicity);
        }

        /// <summary>
        ///     The whole end of the tax phase in one step: power spent, every payout,
        ///     then the mad eat. Returns the payout lines, for the view to animate.
        /// </summary>
        public List<TaxPayout> Collect(Player player, TechEffects effects)
        {
            // The payouts are read before anything is paid: one hex never pays twice
            // against the toxicity its own first line has just left.
            var payouts = Payouts(player, effects);

            player.Resources[ResourceId.Power] = Math.Max(0, player.Resources[ResourceId.Power] - PowerSpent());

            for (var index = 0; index < payouts.Count; index += 1) ApplyPayout(player, payouts[index]);

            Tax.ApplyMadness(player, 0, effects.MadCuredPerTurn);

            return payouts;
        }

        /// <summary>
        ///     A bot's picks: it swaps the rolls that gain the most per power first,
        ///     while its power lasts. A face is worth its payout minus a quarter per
        ///     percent of toxicity it leaves.
        /// </summary>
        public void ApplyBotPicks(Player player, TechEffects effects)
        {
            List<(string hexId, int index, double ratio)> candidates = new();

            for (var rollIndex = 0; rollIndex < Rolls.Count; rollIndex += 1)
            {
                var roll = Rolls[rollIndex];
                var hex = player.FindHex(roll.HexId);
                if (hex == null || Tax.IsDead(hex)) continue;

                var rolledWorth = Worth(roll.Faces[roll.RolledIndex], hex, effects);
                var bestIndex = roll.RolledIndex;
                double bestGain = 0;

                for (var faceIndex = 0; faceIndex < roll.Faces.Length; faceIndex += 1)
                {
                    var gain = Worth(roll.Faces[faceIndex], hex, effects) - rolledWorth;
                    if (gain > bestGain)
                    {
                        bestGain = gain;
                        bestIndex = faceIndex;
                    }
                }

                if (bestIndex != roll.RolledIndex)
                    candidates.Add((roll.HexId, bestIndex, bestGain / PickCost(roll, bestIndex)));
            }

            // Stable, as the prototype's sort is: equal ratios keep the island's hex order.
            foreach (var (hexId, index, _) in candidates.OrderByDescending(candidate => candidate.ratio))
                if (PickRefusal(player, hexId, index) == null)
                    Pick(hexId, index);
        }

        private static double Worth(Face face, HexTile hex, TechEffects effects)
        {
            Tax.FacePayout(face, hex, effects, out var amount, out var toxicity);

            return amount - toxicity * BotToxicityWeight;
        }
    }
}