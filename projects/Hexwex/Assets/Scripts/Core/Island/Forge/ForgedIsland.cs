using System.Collections.Generic;
using Hexwex.Core.Battle.Level;
using Hexwex.Core.Catalog;
using Hexwex.Core.Model;

namespace Hexwex.Core.Island.Forge
{
    /// <summary>One generated island.</summary>
    public sealed class ForgedIsland
    {
        /// <summary>Whether an enemy island sails at the player. <see cref="IslandBehavior.Player" /> on the others.</summary>
        public IslandBehavior Behavior = IslandBehavior.Player;

        /// <summary>The monsters that hold an enemy island, by <see cref="Battle.Combatant.Key" />, one entry each.</summary>
        public List<string> Garrison = new();

        public List<HexTile> Hexes = new();

        public IslandKind Kind = IslandKind.Plain;

        /// <summary>The recipe's name and the island's number in it: "Лесной 2".</summary>
        public string Name;

        public string Recipe;

        /// <summary>The seed text the island grew from. The same spec always grows the same island.</summary>
        public string Seed;

        /// <summary>Where the stronghold of a player's island is meant to go. <c>null</c> on the others.</summary>
        public string StrongholdHexId;

        /// <summary>The structures of an enemy island, at most one on a hex.</summary>
        public List<EnemyStructure> Structures = new();

        /// <summary>The tier of an enemy island, 0 on the others.</summary>
        public int Tier;

        /// <summary>How many hexes of each biome, by <see cref="BiomeId" />.</summary>
        public int[] BiomeCounts()
        {
            var counts = new int[Biomes.All.Count];
            foreach (var hex in Hexes) counts[(int)hex.Biome] += 1;

            return counts;
        }
    }
}