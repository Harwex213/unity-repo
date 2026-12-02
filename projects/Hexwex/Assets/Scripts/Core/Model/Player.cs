using System.Collections.Generic;

namespace Hexwex.Core.Model
{
    public sealed class Player
    {
        /// <summary>
        ///     People in the army. They are part of the population resource, which counts everyone: idle, in the army and in
        ///     buildings.
        /// </summary>
        public int Army;

        /// <summary>The player holds the boss's trophy technology. It unlocks the central converter.</summary>
        public bool BossSlain;

        /// <summary>The world cell the island is flying over.</summary>
        public string CellId = "";

        /// <summary>Banner colour, as the prototype's <c>#rrggbb</c>.</summary>
        public string Color;

        /// <summary>A defeated rival is out of the game: it no longer plays its phases.</summary>
        public bool Eliminated;

        /// <summary>Losing every building is a defeat only for a player who had something to lose.</summary>
        public bool HasHadBuildings;

        public List<HexTile> Hexes = new();
        public string Id;
        public bool IsHuman;
        public string Nickname;
        public ResourcePool Resources = new();

        /// <summary>The hex the stronghold stands on, or <c>null</c> before it is placed.</summary>
        public string StrongholdHexId;

        public int Techs;

        /// <summary>The island's toxicity meter, 0..1000.</summary>
        public int ToxicMeter;

        public HexTile FindHex(string hexId)
        {
            for (var index = 0; index < Hexes.Count; index += 1)
                if (Hexes[index].Id == hexId)
                    return Hexes[index];

            return null;
        }
    }
}