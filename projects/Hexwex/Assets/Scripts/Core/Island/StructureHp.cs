using System;
using System.Collections.Generic;
using Hexwex.Core.Common;
using Hexwex.Core.Model;

namespace Hexwex.Core.Island
{
    /// <summary>
    ///     Hit points of what stands on a hex (<c>core/structure-hp.ts</c>). A
    ///     building that falls in battle is razed. The stronghold that falls becomes
    ///     ruins at 0 hp: ruins roll no die and pay no power until they are repaired.
    ///     At the end of every turn each damaged structure regains 25% of its max hp.
    ///     The hit points are three times the prototype's and the bolt four times, to
    ///     match the unit stats of the Ostrov config.
    /// </summary>
    public static class StructureHp
    {
        private const int StrongholdMaxHp = 1800;
        private const double RepairSharePerTurn = 0.25;

        /// <summary>The stronghold also shoots: its bolt in the cleanup phase. The range is in hex steps.</summary>
        public const double DefenseDamage = 56;

        public const double DefenseCooldown = 1.3;
        public const double DefenseRange = 4;

        /// <summary>A building the table does not list yet, as the buildings of the config.</summary>
        private const int DefaultBuildingMaxHp = 450;

        private static readonly Dictionary<BuildingId, int> BuildingMaxHp = new()
        {
            { BuildingId.Farm, 360 },
            { BuildingId.Sawmill, 420 },
            { BuildingId.Village, 450 },
            { BuildingId.Observatory, 480 },
            { BuildingId.University, 510 },
            { BuildingId.Mine, 540 },
            { BuildingId.MasonsGuild, 600 },
            { BuildingId.Converter, 900 }
        };

        public static StructureKind ToKind(BuildingId buildingId)
        {
            return (StructureKind)(int)buildingId;
        }

        public static StructureKind? KindOn(Player player, HexTile hex)
        {
            if (player != null && player.StrongholdHexId == hex.Id) return StructureKind.Stronghold;

            return hex.Building.HasValue ? ToKind(hex.Building.Value) : null;
        }

        private static int MaxHp(StructureKind kind)
        {
            return kind == StructureKind.Stronghold ? StrongholdMaxHp : (BuildingMaxHp.TryGetValue((BuildingId)(int)kind, out var hp) ? hp : DefaultBuildingMaxHp);
        }

        /// <summary>Current hp of what stands on the hex. Returns <c>false</c> for an empty hex.</summary>
        public static bool TryGet(Player player, HexTile hex, out StructureKind kind, out int hp, out int max)
        {
            var found = KindOn(player, hex);
            if (!found.HasValue)
            {
                kind = default;
                hp = 0;
                max = 0;

                return false;
            }

            kind = found.Value;
            max = MaxHp(kind);
            hp = hex.DamagedKind == kind ? hex.DamagedHp : max;

            return true;
        }

        public static bool IsRuinedStronghold(Player player, HexTile hex)
        {
            return TryGet(player, hex, out var kind, out var hp, out _) && kind == StructureKind.Stronghold && hp <= 0;
        }

        /// <summary>Sets the structure on the hex to <paramref name="hp" />. Full health drops the damage record.</summary>
        public static void Set(HexTile hex, StructureKind kind, double hp)
        {
            if (hp >= MaxHp(kind))
            {
                hex.DamagedKind = null;
                hex.DamagedHp = 0;

                return;
            }

            hex.DamagedKind = kind;
            hex.DamagedHp = Math.Max(0, JsMath.Round(hp));
        }

        /// <summary>The free repair at the end of a turn. <paramref name="skipHexIds" /> are ruins made this turn.</summary>
        public static void RepairIsland(Player player, ICollection<string> skipHexIds)
        {
            for (var index = 0; index < player.Hexes.Count; index += 1)
            {
                var hex = player.Hexes[index];
                if (!TryGet(player, hex, out var kind, out var hp, out var max) || hp >= max) continue;

                if (skipHexIds != null && skipHexIds.Contains(hex.Id)) continue;

                Set(hex, kind, hp + max * RepairSharePerTurn);
            }
        }
    }
}