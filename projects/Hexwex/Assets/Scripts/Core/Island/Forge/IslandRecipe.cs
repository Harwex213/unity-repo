using System;
using System.Collections.Generic;
using System.Linq;
using Hexwex.Core.Localization;

namespace Hexwex.Core.Island.Forge
{
    /// <summary>
    ///     One type of island and how many of it to make: its size and shape, which
    ///     biomes it is made of and in what amounts, how they lie together, and what
    ///     stands on it already.
    /// </summary>
    public sealed class IslandRecipe
    {
        public const int MinSize = 1;
        public const int MaxSize = 200;

        /// <summary>A weight or a count per biome, by <see cref="BiomeId" />.</summary>
        public int[] Biomes = DefaultWeights();

        /// <summary>The share of hexes, 0..1, that start with a building that suits their biome.</summary>
        public double BuildingChance;

        /// <summary>0 scatters every biome hex by hex; 1 keeps each biome in one region.</summary>
        public double Clumping = 0.6;

        /// <summary>0 grows a ragged, stringy outline; 1 a round, solid one.</summary>
        public double Compactness = 0.6;

        /// <summary>How many islands of this type the set holds.</summary>
        public int Count = 1;

        /// <summary>What only an enemy island reads.</summary>
        public EnemyRules Enemy = new();

        /// <summary>
        ///     Hexes to mine, to log and to farm each, close to the stronghold of a
        ///     player's island. 0 leaves it to chance and <see cref="RequireBuildable" />.
        /// </summary>
        public int FairStart = 2;

        public IslandKind Kind = IslandKind.Plain;

        public BiomeAmountMode Mode = BiomeAmountMode.Share;

        public string Name = Loc.T("island.default_name");

        /// <summary>0 lets any biomes touch; 1 keeps apart those that do not fit, such as a volcano and snow.</summary>
        public double Naturalness;

        /// <summary>Makes sure the island has somewhere to mine, to log and to farm. It may change a hex or two.</summary>
        public bool RequireBuildable = true;

        public IslandShape Shape = IslandShape.Blob;

        /// <summary>
        ///     Stronghold hexes picked by hand, by the seed of the island they were
        ///     picked on. An island grown from another seed is another island, so it does
        ///     not inherit the pick.
        /// </summary>
        public Dictionary<string, string> StrongholdPicks = new();

        /// <summary>Hexes per island in <see cref="BiomeAmountMode.Share" />; ignored in <see cref="BiomeAmountMode.Count" />.</summary>
        public int Size = 30;

        public int ToxicityMax;
        public int ToxicityMin;

        /// <summary>The number of hexes an island of this type has.</summary>
        public int IslandSize
        {
            get
            {
                if (Mode == BiomeAmountMode.Count)
                {
                    var sum = Biomes.Where(amount => amount > 0).Sum();
                    if (sum > 0) return Math.Min(MaxSize, sum);
                }

                return Math.Max(MinSize, Math.Min(MaxSize, Size));
            }
        }

        /// <summary>The game's own biome weights.</summary>
        public static int[] DefaultWeights()
        {
            return Catalog.Biomes.All.Select(biome => IslandGen.DefaultBiomeWeight(biome.Id)).ToArray();
        }

        public IslandRecipe Clone()
        {
            var copy = (IslandRecipe)MemberwiseClone();
            copy.Biomes = (int[])Biomes.Clone();
            copy.Enemy = Enemy.Clone();
            copy.StrongholdPicks = new Dictionary<string, string>();

            return copy;
        }
    }
}