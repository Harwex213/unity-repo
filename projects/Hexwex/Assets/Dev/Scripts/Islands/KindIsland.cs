using System.Collections.Generic;
using Hexwex.Core.Battle.Level;
using Hexwex.Core.Island.Forge;
using Hexwex.Core.Model;

namespace Hexwex.Dev.Islands
{
    /// <summary>One generated island: its land, and the stronghold or the monsters on it.</summary>
    public sealed class KindIsland
    {
        /// <summary>Whether an enemy island sails at the player. <see cref="IslandBehavior.Player" /> on the others.</summary>
        public IslandBehavior Behavior = IslandBehavior.Player;

        /// <summary>The monsters that hold an enemy island, by <see cref="Core.Battle.Combatant.Key" />, one entry each.</summary>
        public List<string> Garrison = new();

        public IslandKind Kind = IslandKind.Plain;
        public ForgedIsland Land;

        /// <summary>Where the stronghold of a player's island is meant to go. <c>null</c> on the others.</summary>
        public string StrongholdHexId;

        /// <summary>The structures of an enemy island, at most one on a hex.</summary>
        public List<EnemyStructure> Structures = new();

        /// <summary>The tier of an enemy island, 0 on the others.</summary>
        public int Tier;

        public List<HexTile> Hexes => Land.Hexes;
        public string Name => Land.Name;
        public string Seed => Land.Seed;
    }
}
