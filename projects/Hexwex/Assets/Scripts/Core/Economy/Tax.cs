using System;
using System.Linq;
using Hexwex.Core.Catalog;
using Hexwex.Core.Common;
using Hexwex.Core.Island;
using Hexwex.Core.Model;

namespace Hexwex.Core.Economy
{
    /// <summary>
    ///     The rules of the tax phase (<c>core/tax.ts</c>). Every building rolls one
    ///     face of its die; the hex's own toxicity eats into what the roll pays out
    ///     and then grows by what the roll leaves behind.
    /// </summary>
    public static class Tax
    {
        /// <summary>A hex this toxic produces nothing at all: the spec's "клетка бесполезна".</summary>
        public const int DeadToxicityPct = 100;

        /// <summary>Past this, the spec forbids food outright, not merely reduces it.</summary>
        public const int FoodBlockedToxicityPct = 50;

        /// <summary>One toxicity point on a face is worth this much of the hex.</summary>
        public const int ToxicityPerFacePointPct = 4;

        public static bool IsDead(HexTile hex)
        {
            return hex.Toxicity >= DeadToxicityPct;
        }

        public static bool IsFoodBlocked(HexTile hex)
        {
            return hex.Toxicity >= FoodBlockedToxicityPct;
        }

        /// <summary>What the face actually pays after the hex's toxicity has taken its cut.</summary>
        public static int EffectiveYield(Face face, HexTile hex)
        {
            if (IsDead(hex)) return 0;

            if (face.Resource == ResourceId.Food && IsFoodBlocked(hex)) return 0;

            return Math.Max(0, JsMath.Round(face.Amount * (1 - hex.Toxicity / 100.0)));
        }

        /// <summary>How much the hex is dirtied by the roll, never past the dead mark.</summary>
        public static int ToxicityGain(Face face, HexTile hex)
        {
            if (IsDead(hex)) return 0;

            return Math.Min(DeadToxicityPct - hex.Toxicity, face.Toxicity * ToxicityPerFacePointPct);
        }

        /// <summary>The island's whole toxicity load: the sum over its hexes.</summary>
        public static int TotalToxicity(Player player)
        {
            return player.Hexes.Sum(hex => hex.Toxicity);
        }

        /// <summary>
        ///     What one face really pays on one hex this turn: the yield after the hex's
        ///     toxicity, the irrigation bonus and the synergy of the building's modules
        ///     (<see cref="ModuleRules.SynergyOn" />), and the toxicity in percent it leaves.
        /// </summary>
        public static void FacePayout(Face face, HexTile hex, TechEffects effects, out int amount, out int toxicity,
            int synergy = 0)
        {
            var raw = EffectiveYield(face, hex);
            // Irrigation adds to a roll that pays food, but never revives a dead hex.
            amount = raw > 0 && face.Resource == ResourceId.Food ? raw + effects.FoodBonus : raw;
            // Nor does the synergy.
            if (raw > 0) amount += synergy;
            toxicity = JsMath.Round(ToxicityGain(face, hex) * effects.ToxicityMultiplier);
        }

        /// <summary>
        ///     The madness step of the tax phase. <paramref name="converted" /> people go
        ///     mad, asylums send up to <paramref name="curedPerTurn" /> of the mad back to
        ///     work, and every mad person left eats one food without working.
        /// </summary>
        public static void ApplyMadness(Player player, int converted, int curedPerTurn)
        {
            var pool = player.Resources;
            var cured = Math.Min(pool[ResourceId.Mad], curedPerTurn);
            var mad = pool[ResourceId.Mad] + converted - cured;

            pool[ResourceId.Population] = pool[ResourceId.Population] - converted + cured;
            pool[ResourceId.Mad] = mad;
            pool[ResourceId.Food] = Math.Max(0, pool[ResourceId.Food] - mad);
        }
    }
}