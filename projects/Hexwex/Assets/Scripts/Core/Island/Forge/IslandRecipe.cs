using System;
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

        public BiomeAmountMode Mode = BiomeAmountMode.Share;

        public string Name = Loc.T("island.default_name");

        /// <summary>Makes sure the island has somewhere to mine, to log and to farm. It may change a hex or two.</summary>
        public bool RequireBuildable = true;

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

            return copy;
        }
    }
}