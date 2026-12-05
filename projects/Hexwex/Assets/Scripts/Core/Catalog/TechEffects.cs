using System;
using System.Collections.Generic;

namespace Hexwex.Core.Catalog
{
    /// <summary>Everything the researched set changes, gathered in one place.</summary>
    public sealed class TechEffects
    {
        /// <summary>The bots have no technologies of their own.</summary>
        public static readonly TechEffects None = Techs.Effects(Array.Empty<TechId>());

        public int FoodBonus;
        public int MadCuredPerTurn;
        public int StoneDiscount;
        public double ToxicityMultiplier = 1;
        public List<string> UnlockedUnits = new();
    }
}