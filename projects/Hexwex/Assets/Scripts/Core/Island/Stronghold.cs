using System;
using Hexwex.Core.Common;
using Hexwex.Core.Localization;
using Hexwex.Core.Model;

namespace Hexwex.Core.Island
{
    /// <summary>
    ///     The stronghold (твердыня) is the seat of a player's power
    ///     (<c>core/stronghold.ts</c>). Every player puts exactly one on their island
    ///     before the first turn. It is not one of the seven buildings: it cannot be
    ///     built, demolished or built over. It still rolls a die in the tax phase, and
    ///     it is the only source of power (власть).
    /// </summary>
    public static class Stronghold
    {
        public static string Label => Loc.T("stronghold.name");

        /// <summary>Power the stronghold pays at the end of every tax phase, on top of its roll.</summary>
        private const int PowerPerTurn = 1;

        /// <summary>The file name of the stronghold's icon and hex sprite in the prototype's assets.</summary>
        public const string ArtName = "stronghold";

        /// <summary>
        ///     The stronghold's die: 3 wood, 3 stone, 3 food or 2 hammers. Each face
        ///     leaves as many toxicity points as it pays: 3 stone leave 3 points, 2
        ///     hammers leave 2. The die is the same on every biome, so it has no biome face.
        /// </summary>
        public static readonly Face[] Faces =
        {
            new(ResourceId.Wood, 3, 3),
            new(ResourceId.Stone, 3, 3),
            new(ResourceId.Food, 3, 3),
            new(ResourceId.Hammers, 2, 2)
        };

        /// <summary>What the stronghold pays every tax phase without a roll. It leaves no toxicity.</summary>
        public static readonly AlwaysYield[] AlwaysYields = { new(ResourceId.Power, PowerPerTurn) };

        /// <summary>A stronghold goes on a hex of the player's own island that has no building.</summary>
        public static bool CanPlace(Player player, string hexId)
        {
            var hex = player.FindHex(hexId);

            return hex is { Building: null };
        }

        public static bool IsStrongholdHex(Player player, string hexId)
        {
            return player != null && player.StrongholdHexId == hexId;
        }

        /// <summary>
        ///     Puts the stronghold on a hex. A second call moves it. A building on the
        ///     target hex is cleared: a bot may pick a built hex when its island has no
        ///     free one.
        /// </summary>
        public static void Place(Player player, string hexId)
        {
            var hex = player.FindHex(hexId);
            if (hex != null) hex.Building = null;

            player.StrongholdHexId = hexId;
        }

        /// <summary>
        ///     Where a bot puts its stronghold: a free hex nearest to the island centre.
        ///     A tie is broken by the seeded generator. Returns <c>null</c> only for an
        ///     island with no hexes.
        /// </summary>
        public static string PickHex(Player player, Rng rng)
        {
            var candidates = player.Hexes.FindAll(hex => hex.Building == null);
            if (candidates.Count == 0) candidates = player.Hexes;

            if (candidates.Count == 0) return null;

            var nearest = int.MaxValue;
            for (var index = 0; index < candidates.Count; index += 1)
                nearest = Math.Min(nearest, HexMath.Distance(candidates[index].Q, candidates[index].R, 0, 0));

            var central = candidates.FindAll(hex => HexMath.Distance(hex.Q, hex.R, 0, 0) == nearest);

            return rng.Pick(central).Id;
        }
    }
}