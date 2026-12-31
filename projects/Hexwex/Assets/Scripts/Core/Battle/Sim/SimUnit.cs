using System.Collections.Generic;
using Hexwex.Core.Battle.Level;
using Hexwex.Core.Catalog;
using Hexwex.Core.Model;

namespace Hexwex.Core.Battle.Sim
{
    public sealed class SimUnit
    {
        /// <summary>Unit vector toward the last target, for the attack lunge.</summary>
        public double AimX = 1;

        public double AimY;
        public bool Alive = true;
        public double Cooldown;
        public double Damage;
        public int HomeIsland;

        /// <summary>Flyers: the node under them, or -1 over water.</summary>
        public int HoverNode = -1;

        public double Hp;
        public int Id;
        public List<int> IdlePath = new();
        public double IdleWait;

        /// <summary>The unit stands in the fog: it is seen, and it sees, only from close by.</summary>
        public bool InFog;

        public int LastAttackTick = -1000;
        public int LastHurtTick = -1000;

        /// <summary>Ground units: position relative to the island of <see cref="Node" />.</summary>
        public double Lx;

        public double Ly;
        public int MaxHp;

        /// <summary>The tripwire of a structure. <c>null</c> when it has none, or once it has gone off.</summary>
        public ModuleAttack Mine;

        /// <summary>The node the unit walks to, or -1.</summary>
        public int NextNode = -1;

        /// <summary>Ground units: the hex node they stand on. -1 for a flyer.</summary>
        public int Node;

        public double Px;
        public double Py;
        public CleanupSide Side;

        /// <summary>Offset from the hex centre, so units on one hex do not stack.</summary>
        public double SlotX;

        public double SlotY;
        public Combatant Stats;

        /// <summary>What the structure is, for a building or the stronghold. <c>null</c> for a unit.</summary>
        public StructureKind? Structure;

        /// <summary>
        ///     The hex index on the player's island for a building or the stronghold,
        ///     -1 for a unit. A structure never moves; the stronghold and a turret shoot.
        /// </summary>
        public int StructureHex = -1;

        public double Vx;
        public double Vy;
        public double X;
        public double Y;

        public bool IsStructure => StructureHex >= 0;
    }
}