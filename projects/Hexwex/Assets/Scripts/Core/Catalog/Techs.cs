using System;
using System.Collections.Generic;

namespace Hexwex.Core.Catalog
{
    /// <summary>
    ///     The technology tree (<c>core/techs.ts</c>). Science unlocks the units the
    ///     clearing phase fields, cheapens the build phase and slows the toxicity the
    ///     tax phase produces.
    /// </summary>
    public static class Techs
    {
        /// <summary>The boss's trophy. It unlocks the central converter.</summary>
        public const TechId BossTechId = TechId.CentralConversion;

        private const double FiltersToxicityMultiplier = 0.75;

        private static readonly TechId[] NoTechs = Array.Empty<TechId>();
        private static readonly string[] NoUnits = Array.Empty<string>();

        /// <summary>The order is the order of <see cref="TechId" />.</summary>
        public static readonly IReadOnlyList<Tech> All = new[]
        {
            new Tech(TechId.Spears, TechBranch.Military, 8, NoTechs, new[] { "spearman" }),
            new Tech(TechId.Swords, TechBranch.Military, 18, new[] { TechId.Spears }, new[] { "swordsman" }),
            new Tech(TechId.Halberds, TechBranch.Military, 30, new[] { TechId.Swords }, new[] { "halberdier" }),
            new Tech(TechId.Knighthood, TechBranch.Military, 48, new[] { TechId.Halberds }, new[] { "knight" }),
            new Tech(TechId.Slings, TechBranch.Military, 8, NoTechs, new[] { "slinger" }),
            new Tech(TechId.Archery, TechBranch.Military, 20, new[] { TechId.Slings }, new[] { "archer" }),
            new Tech(TechId.Longbow, TechBranch.Military, 34, new[] { TechId.Archery }, new[] { "longbowman" }),
            new Tech(TechId.Gunpowder, TechBranch.Military, 52, new[] { TechId.Longbow }, new[] { "musketeer" }),
            new Tech(TechId.Stables, TechBranch.Military, 24, new[] { TechId.Slings },
                new[] { "cavalry_slinger", "cavalry_archer" }),
            new Tech(TechId.HeavyStables, TechBranch.Military, 44,
                new[] { TechId.Stables, TechId.Longbow },
                new[] { "cavalry_longbowman", "cavalry_musketeer" }),
            new Tech(TechId.Falconry, TechBranch.Military, 26, NoTechs, new[] { "crow", "great_eagle" }),
            new Tech(TechId.GriffinRoost, TechBranch.Military, 56,
                new[] { TechId.Falconry, TechId.Knighthood },
                new[] { "griffin" }),
            new Tech(TechId.Masonry, TechBranch.Economy, 14, NoTechs, NoUnits),
            new Tech(TechId.Irrigation, TechBranch.Economy, 16, NoTechs, NoUnits),
            new Tech(TechId.Filters, TechBranch.Ecology, 22, NoTechs, NoUnits),
            new Tech(TechId.Asylums, TechBranch.Ecology, 30, new[] { TechId.Filters }, NoUnits),
            new Tech(TechId.CentralConversion, TechBranch.Ecology, 0, NoTechs, NoUnits,
                true)
        };

        public static Tech Get(TechId id)
        {
            return All[(int)id];
        }

        public static TechEffects Effects(ICollection<TechId> researched)
        {
            var effects = new TechEffects();
            // The militia needs no research: an island can always arm its farmers.
            effects.UnlockedUnits.Add("militia");

            for (var index = 0; index < All.Count; index += 1)
                if (researched.Contains(All[index].Id))
                    effects.UnlockedUnits.AddRange(All[index].Unlocks);

            effects.StoneDiscount = researched.Contains(TechId.Masonry) ? 1 : 0;
            effects.FoodBonus = researched.Contains(TechId.Irrigation) ? 1 : 0;
            effects.ToxicityMultiplier = researched.Contains(TechId.Filters) ? FiltersToxicityMultiplier : 1;
            effects.MadCuredPerTurn = researched.Contains(TechId.Asylums) ? 1 : 0;

            return effects;
        }

        public static bool IsAvailable(Tech tech, ICollection<TechId> researched)
        {
            if (tech.Trophy || researched.Contains(tech.Id)) return false;

            for (var index = 0; index < tech.Requires.Length; index += 1)
                if (!researched.Contains(tech.Requires[index]))
                    return false;

            return true;
        }
    }
}