using System.Collections.Generic;
using Hexwex.Core.Island.Forge;

namespace Hexwex.Dev.Islands
{
    /// <summary>
    ///     One type of island of the generator: the game's <see cref="IslandRecipe" />
    ///     for its land, and around it what makes it a player's or an enemy's.
    /// </summary>
    public sealed class IslandType
    {
        /// <summary>What only an enemy island reads.</summary>
        public EnemyRules Enemy = new();

        /// <summary>
        ///     Hexes to mine, to log and to farm each, close to the stronghold of a
        ///     player's island. 0 leaves it to chance and <see cref="IslandRecipe.RequireBuildable" />.
        /// </summary>
        public int FairStart = 2;

        public IslandKind Kind = IslandKind.Plain;

        /// <summary>Size, biomes, toxicity and buildings.</summary>
        public IslandRecipe Land = new();

        /// <summary>0 lets any biomes touch; 1 keeps apart those that do not fit, such as a volcano and snow.</summary>
        public double Naturalness;

        public IslandShape Shape = IslandShape.Blob;

        /// <summary>
        ///     Stronghold hexes picked by hand, by the seed of the island they were
        ///     picked on. An island grown from another seed is another island, so it does
        ///     not inherit the pick.
        /// </summary>
        public Dictionary<string, string> StrongholdPicks = new();

        public IslandType Clone()
        {
            var copy = (IslandType)MemberwiseClone();
            copy.Land = Land.Clone();
            copy.Enemy = Enemy.Clone();
            copy.StrongholdPicks = new Dictionary<string, string>();

            return copy;
        }
    }
}
