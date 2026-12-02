using System.Collections.Generic;

namespace Hexwex.Core.Island.Forge
{
    /// <summary>What a set of islands is made from: a seed and the island types.</summary>
    public sealed class IslandSetSpec
    {
        public List<IslandRecipe> Recipes = new();
        public string Seed = "Mom010";
    }
}