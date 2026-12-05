namespace Hexwex.Core.Battle
{
    /// <summary>
    ///     Combat stats of the cleanup phase. Distances are in hex steps and speeds in
    ///     hex steps per second, so the numbers read the same at any zoom. One hex step
    ///     is the distance between two neighbouring hex centres.
    /// </summary>
    public class Combatant
    {
        /// <summary>Seconds between two hits.</summary>
        public double Cooldown;

        /// <summary>Damage to one hit, before the ±15% roll.</summary>
        public double Damage;

        /// <summary>A flyer crosses open water and ignores hex paths.</summary>
        public bool Flying;

        public int Hp;

        /// <summary>The icon in <c>Resources/Icons</c>.</summary>
        public string Icon;

        /// <summary>The prototype's id: <c>militia</c>, <c>wolf</c>, and so on.</summary>
        public string Key;

        public string Label;

        /// <summary><see cref="Battle.Projectile.None" /> for melee.</summary>
        public Projectile Projectile;

        /// <summary>Reach in hex steps. Melee is 1: it hits the same or a neighboring hex.</summary>
        public double Range = 1;

        /// <summary>Hex steps per second.</summary>
        public double Speed;
    }
}