using System.Collections.Generic;
using System.Linq;
using Hexwex.Core.Battle.Level;
using Hexwex.Core.Common;

namespace Hexwex.Core.Battle.Sim
{
    public partial class CleanupSim
    {
        /* ---------- skills ---------- */

        /// <summary>Why the skill cannot be cast right now, or <c>null</c>. The target is checked by the cast itself.</summary>
        public string SkillRefusal()
        {
            if (Status != SimStatus.Running) return "Бой окончен";

            if (Tick < _skillReadyTick) return "«" + ShatterSkill.Label + "» ещё восстанавливается";

            if (Mana < ShatterSkill.ManaCost) return "Не хватает маны: нужно " + ShatterSkill.ManaCost;

            return null;
        }

        /// <summary>
        ///     What a cast at the target would destroy: the hex itself and every piece of
        ///     its island that loses touch with the core. The core of the player's island
        ///     is the piece with the stronghold; the core of any other island is its
        ///     largest piece. Returns <c>null</c> and the reason when the cast is refused.
        /// </summary>
        public List<int> ShatterPlan(int islandIndex, int hexIndex, out string refusal)
        {
            refusal = null;
            var island = islandIndex >= 0 && islandIndex < Islands.Count ? Islands[islandIndex] : null;
            if (island == null || island.IsGone || hexIndex < 0 || hexIndex >= island.Hexes.Count)
            {
                refusal = "Здесь нечего разрушать";

                return null;
            }

            if (island.Hexes[hexIndex].Stronghold)
            {
                refusal = "Гекс твердыни разрушить нельзя";

                return null;
            }

            var player = PlayerIsland;
            if (player != null && island.Index != 0)
            {
                var reach = ShatterSkill.Reach + player.Body.Radius;
                var node = island.Nodes[hexIndex];
                if (CleanupMath.Hypot(_nodeX[node] - player.CenterX, _nodeY[node] - player.CenterY) > reach)
                {
                    refusal = "Слишком далеко: подведите остров ближе";

                    return null;
                }
            }

            // The pieces of the island without the target hex.
            var byCell = new Dictionary<Axial, int>();
            for (var index = 0; index < island.Hexes.Count; index += 1)
                byCell[new Axial(island.Hexes[index].Q, island.Hexes[index].R)] = index;

            var pieceOf = Enumerable.Repeat(-1, island.Hexes.Count).ToArray();
            var pieces = new List<List<int>>();

            for (var first = 0; first < island.Hexes.Count; first += 1)
            {
                if (first == hexIndex || pieceOf[first] != -1) continue;

                var piece = new List<int> { first };
                pieceOf[first] = pieces.Count;
                for (var head = 0; head < piece.Count; head += 1)
                {
                    var current = island.Hexes[piece[head]];
                    foreach (var step in HexMath.Directions)
                        if (byCell.TryGetValue(new Axial(current.Q + step.Q, current.R + step.R), out var next) &&
                            next != hexIndex && pieceOf[next] == -1)
                        {
                            pieceOf[next] = pieces.Count;
                            piece.Add(next);
                        }
                }

                pieces.Add(piece);
            }

            var strongholdHex = island.Hexes.FindIndex(hex => hex.Stronghold);
            var core = -1;
            if (island.Index == 0 && strongholdHex >= 0)
                core = pieceOf[strongholdHex];
            else
                for (var index = 0; index < pieces.Count; index += 1)
                    if (core < 0 || pieces[index].Count > pieces[core].Count)
                        core = index;

            if (island.Index == 0 && core < 0)
            {
                refusal = "Это последний гекс вашего острова";

                return null;
            }

            var removed = new List<int> { hexIndex };
            for (var index = 0; index < pieces.Count; index += 1)
                if (index != core)
                    removed.AddRange(pieces[index]);

            return removed;
        }

        /// <summary>Casts the skill at a hex. Returns <c>null</c> on success, or the reason it was refused.</summary>
        public string CastShatter(int islandIndex, int hexIndex)
        {
            var refusal = SkillRefusal();
            if (refusal != null) return refusal;

            var removed = ShatterPlan(islandIndex, hexIndex, out refusal);
            if (removed == null) return refusal;

            RemoveHexes(Islands[islandIndex], removed);
            RefreshWorld();
            Mana -= ShatterSkill.ManaCost;
            ManaSpent += ShatterSkill.ManaCost;
            _skillReadyTick = Tick + JsMath.Round(ShatterSkill.CooldownSeconds * TickHz);

            return null;
        }
    }
}