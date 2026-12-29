using System.Collections.Generic;
using System.Linq;
using Hexwex.Core.Island.Forge;

namespace Hexwex.Dev.Islands
{
    /// <summary>What the generator makes a set of islands from: a seed and the island types.</summary>
    public sealed class IslandTypeSet
    {
        public string Seed = new IslandSetSpec().Seed;
        public List<IslandType> Types = new();

        /// <summary>The part of the set the game's own classes know.</summary>
        public IslandSetSpec ToSpec()
        {
            return new IslandSetSpec { Seed = Seed, Recipes = Types.Select(type => type.Land).ToList() };
        }
    }
}
