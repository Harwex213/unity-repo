namespace Hexwex.Core.Battle
{
    /// <summary>
    ///     An active skill of the cleanup phase (<c>core/skills.ts</c>). A skill is
    ///     cast on one hex of any island in reach and is paid with mana. The battle
    ///     keeps the cooldown; the player keeps the pool, so mana spent in battle is
    ///     gone after it. There is one skill so far.
    /// </summary>
    public static class ShatterSkill
    {
        public const string Label = "Разрушить землю";

        public const string Description =
            "Разрушает гекс острова: врага или свой, например токсичный. Части острова, которые потеряли связь с ядром, откалываются и падают. Гекс твердыни разрушить нельзя.";

        public const int ManaCost = 2;
        public const double CooldownSeconds = 6;
        public const string HotkeyLabel = "Q";

        /// <summary>How far past the rim of the player's island the skill reaches, in the prototype's units.</summary>
        public const double Reach = 700;
    }
}