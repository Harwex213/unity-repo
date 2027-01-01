namespace Hexwex.Core.Catalog
{
    /// <summary>How a module fights in the clear phase. A turret shoots again and again, a mine goes off once a battle.</summary>
    public sealed class ModuleAttack
    {
        /// <summary>Seconds between two shots. A mine has no use for it.</summary>
        public readonly double Cooldown;

        public readonly double Damage;

        /// <summary>Reach in hex steps.</summary>
        public readonly double Range;

        public ModuleAttack(double damage, double range, double cooldown = 0)
        {
            Damage = damage;
            Range = range;
            Cooldown = cooldown;
        }
    }
}
