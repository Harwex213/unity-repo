using Hexwex.Core.Catalog;
using Hexwex.Core.Model;

namespace Hexwex.Core.Globe
{
    public sealed class WorldCell
    {
        /// <summary>True once the player has flown into this island cell: its fight is on.</summary>
        public bool Activated;

        /// <summary>What the wild islands here are made of. Only island cells use it.</summary>
        public BiomeId Biome;

        /// <summary>
        ///     The boss's lair. There is one per world, far from every starting island.
        ///     Its fight never clears for good: every player who flies in fights the
        ///     boss on their own, until they have defeated it (<see cref="Player.BossSlain" />).
        /// </summary>
        public bool Boss;

        public Vec3 Center;

        /// <summary>True once the clearing phase has emptied this cell of enemies.</summary>
        public bool Cleared;

        /// <summary>
        ///     The faction whose mobs hold the wild islands here. It stays after the
        ///     cell is cleared. <c>null</c> for clouds, settlements and the players'
        ///     home cells.
        /// </summary>
        public FactionId? Faction;

        /// <summary><c>c</c> and the index.</summary>
        public string Id;

        /// <summary>The position of the cell in <see cref="World.Cells" />.</summary>
        public int Index;

        /// <summary>Wild enemy islands waiting in an island cell. Zero everywhere else.</summary>
        public int IslandCount;

        public CellKind Kind;

        /// <summary>The indexes of the cells that touch this one, ascending.</summary>
        public int[] Neighbors;

        /// <summary>The player whose island sits in this cell, if any.</summary>
        public string OwnerId;

        /// <summary>The cell's outline on the unit sphere, wound counter-clockwise.</summary>
        public Vec3[] Polygon;

        public bool Revealed;

        /// <summary>Toxicity left behind here. It never falls, as the spec insists.</summary>
        public int ToxicTrail;

        /// <summary>Which drawing of its kind the prototype's globe shows, and how it is turned.</summary>
        public int Variant;
    }
}