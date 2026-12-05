namespace Hexwex.Core.Battle
{
    public sealed class Unit : Combatant
    {
        public UnitClass Class;

        /// <summary>How many people the unit costs to field.</summary>
        public int Upkeep;
    }
}