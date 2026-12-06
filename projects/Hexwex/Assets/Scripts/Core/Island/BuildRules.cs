using System.Linq;
using Hexwex.Core.Catalog;
using Hexwex.Core.Common;
using Hexwex.Core.Localization;
using Hexwex.Core.Model;

namespace Hexwex.Core.Island
{
    /// <summary>
    ///     The rules of the build phase: what can go on a hex, what can be demolished,
    ///     and the stronghold's soil cleansing (<c>core/build-check.ts</c>,
    ///     <c>core/demolish.ts</c>, <c>core/soil-cleanse.ts</c>). Every check returns
    ///     <c>null</c> when the action is allowed, or the reason why not, so a hint
    ///     cannot promise what the click then refuses.
    /// </summary>
    public static class BuildRules
    {
        public static string BuildRefusal(Player player, HexTile hex, Building building, int stoneDiscount)
        {
            if (!Buildings.IsUnlocked(player, building))
                return Loc.F("build.locked_until_boss", building.Label);

            if (building.Id == BuildingId.Converter && Buildings.HasConverter(player))
                return Loc.F("build.already_built", building.Label);

            if (Stronghold.IsStrongholdHex(player, hex.Id)) return Loc.T("build.stronghold_here");

            if (hex.Building.HasValue) return Loc.T("build.hex_taken");

            if (!Buildings.CanBuildOn(building, hex.Biome))
                return Loc.F("build.wrong_biome", building.Label, Biomes.Get(hex.Biome).Label);

            if (!Buildings.CanAfford(player.Resources, building, stoneDiscount))
                return Loc.F("build.no_resources", building.Label);

            return null;
        }

        public static string DemolishRefusal(Player player, HexTile hex)
        {
            if (player.StrongholdHexId == hex.Id) return Loc.T("build.stronghold_no_demolish");

            if (!hex.Building.HasValue) return Loc.T("build.nothing_to_demolish");

            return null;
        }

        /// <summary>Removes the building. Its toxicity is wiped: the spec's "уменьшение токсичности через уничтожение".</summary>
        public static void Demolish(HexTile hex)
        {
            hex.Building = null;
            hex.Toxicity = 0;
            // The workers become idle.
            hex.Workers = 0;
        }

        /// <summary>A hex that can take the cleansing while <paramref name="sacrificeHexId" /> is sacrificed.</summary>
        public static bool IsPurifiable(HexTile hex, string sacrificeHexId)
        {
            return hex.Id != sacrificeHexId && hex.Toxicity > 0;
        }

        /// <summary>
        ///     Any hex can be sacrificed, empty, built or dead, except the stronghold
        ///     hex. The island must stay one piece.
        /// </summary>
        public static string SacrificeRefusal(Player player, HexTile hex)
        {
            if (player.StrongholdHexId == hex.Id) return Loc.T("build.stronghold_no_sacrifice");

            var rest = player.Hexes.Where(other => other.Id != hex.Id).Select(other => other.Axial).ToList();
            if (!HexMath.IsConnected(rest)) return Loc.T("build.island_would_split");

            // A sacrifice with nothing left to purify would only shrink the island.
            if (!player.Hexes.Any(other => IsPurifiable(other, hex.Id)))
                return Loc.T("build.only_toxic_hex");

            return null;
        }

        public static string PurifyRefusal(HexTile hex, string sacrificeHexId)
        {
            if (hex.Id == sacrificeHexId) return Loc.T("build.hex_sacrificed");

            if (hex.Toxicity <= 0) return Loc.T("build.soil_clean");

            return null;
        }

        /// <summary>Whether the stronghold can cleanse soil now. The action works once per turn.</summary>
        public static string SoilCleanseRefusal(Player player, bool usedThisTurn)
        {
            if (usedThisTurn) return Loc.T("build.cleansed_this_turn");

            if (!player.Hexes.Any(hex => hex.Toxicity > 0)) return Loc.T("build.no_toxic_soil");

            if (!player.Hexes.Any(hex => SacrificeRefusal(player, hex) == null))
                return Loc.T("build.no_sacrifice_hex");

            return null;
        }

        /// <summary>The sacrificed hex leaves the island with its building, and the target is clean.</summary>
        public static void CleanseSoil(Player player, string sacrificeHexId, string purifyHexId)
        {
            player.Hexes.RemoveAll(hex => hex.Id == sacrificeHexId);

            var target = player.FindHex(purifyHexId);
            if (target != null) target.Toxicity = 0;
        }
    }
}