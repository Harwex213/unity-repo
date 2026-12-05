using System;
using System.Collections.Generic;
using System.Linq;
using Hexwex.Core.Catalog;
using Hexwex.Core.Common;
using Hexwex.Core.Island;
using Hexwex.Core.Model;

namespace Hexwex.Core.Economy.Slot
{
    /// <summary>
    ///     The island's toxicity meter and the slot under it (<c>core/toxic-slot.ts</c>).
    ///     The meter. Every player has one meter, 0..1000. In the tax phase each
    ///     percent of toxicity a building leaves on its hex adds 2.5 points to the
    ///     meter. The meter never drops by itself. Only a lucky spin lowers it.
    ///     The slot. Once per turn, when the tax phase ends, a meter at "Малые" or
    ///     above spins three reels. Each reel shows a bad symbol with the chance of
    ///     the level. At a full meter one reel always shows a skull. The number of bad
    ///     symbols picks the outcome, and the level and the outcome pick one event
    ///     from the catalog. Everything is seeded by the world seed, the turn and the
    ///     player, so a spin can be replayed exactly.
    /// </summary>
    public static class ToxicSlot
    {
        public const int MeterMax = 1000;
        public const double MeterPerHexToxicityPct = 2.5;
        public const int ReelCount = 3;

        public static readonly IReadOnlyList<MeterZone> Zones = new[]
        {
            new MeterZone(0, 0, 249, "Нет последствий", "Нет последствий"),
            new MeterZone(1, 250, 499, "Малые", "Малые последствия"),
            new MeterZone(2, 500, 799, "Значительные", "Значительные последствия"),
            new MeterZone(3, 800, MeterMax, "Катастрофические", "Катастрофические последствия")
        };

        /// <summary>The chance that one reel shows a bad symbol, per level. Level 0 never spins.</summary>
        private static readonly double[] BadChanceByLevel = { 0, 0.35, 0.55, 0.75 };

        public static readonly IReadOnlyDictionary<SlotOutcome, string> OutcomeLabels =
            new Dictionary<SlotOutcome, string>
            {
                { SlotOutcome.Luck, "Удача" },
                { SlotOutcome.Fortune, "Малая удача" },
                { SlotOutcome.Misfortune, "Несчастье" },
                { SlotOutcome.Disaster, "Бедствие" }
            };

        /// <summary>
        ///     The catalog: one event per level and outcome. The bad events grow from the
        ///     bandits of "Малые" to the garbage worm of "Катастрофические", the lucky
        ///     ones grow with the level too.
        /// </summary>
        public static readonly IReadOnlyList<SlotEvent> Events = new[]
        {
            new SlotEvent("clean-wind", 1, SlotOutcome.Luck, "Чистый ветер",
                "Ветер переменился и унёс ядовитую дымку за край острова.", "scouting",
                SlotEffect.Meter(100, 150)),
            new SlotEvent("spoil-heap", 1, SlotOutcome.Fortune, "Находка в отвалах",
                "Старатели перебрали отвалы и нашли годный камень и доски.", "stone",
                SlotEffect.Gain(ResourceId.Stone, 4), SlotEffect.Gain(ResourceId.Wood, 3)),
            new SlotEvent("bandits", 1, SlotOutcome.Misfortune, "Налёт бандитов",
                "По ядовитому следу острова пришли бандиты и унесли часть еды и камня.", "archer",
                SlotEffect.Loss(ResourceId.Food, 20, 1), SlotEffect.Loss(ResourceId.Stone, 20, 1)),
            new SlotEvent("fumes", 1, SlotOutcome.Disaster, "Испарения",
                "Над стоками поднялся сладковатый дым. Двое жителей перестали узнавать своих.", "mad",
                SlotEffect.Madness(2), SlotEffect.Loss(ResourceId.Food, 10, 1)),
            new SlotEvent("cleansing-rain", 2, SlotOutcome.Luck, "Очищающий ливень",
                "Тяжёлый ливень смыл отраву со склонов в море.", "mana",
                SlotEffect.Meter(150, 200)),
            new SlotEvent("caravan", 2, SlotOutcome.Fortune, "Брошенный караван",
                "В пустошах нашли ржавый караван с инструментом и печатями прежней власти.", "hammers",
                SlotEffect.Gain(ResourceId.Hammers, 4), SlotEffect.Gain(ResourceId.Power, 1)),
            new SlotEvent("undead", 2, SlotOutcome.Misfortune, "Налёт нечисти",
                "Отрава подняла то, что лежало в земле. Остров отбился, но потерял людей и бойцов.", "zombie",
                SlotEffect.Deaths(2), SlotEffect.Army(2)),
            new SlotEvent("toxic-fog", 2, SlotOutcome.Disaster, "Ядовитый туман",
                "Туман лёг на постройки. Трое сошли с ума, а земля под двумя зданиями прогнила.", "moth",
                SlotEffect.Madness(3), SlotEffect.Pollute(2, 15)),
            new SlotEvent("great-cleansing", 3, SlotOutcome.Luck, "Великое очищение",
                "Небо прорвало чистой водой. Остров дышит так, как не дышал много лет.", "mana",
                SlotEffect.Meter(200, 250)),
            new SlotEvent("witch-gift", 3, SlotOutcome.Fortune, "Дар ведьмы",
                "Болотная ведьма взяла плату отравой: два самых грязных гекса стали чище, в запасе прибавилось маны.",
                "witch",
                SlotEffect.Cleanse(2, 20), SlotEffect.Gain(ResourceId.Mana, 3)),
            new SlotEvent("ghouls", 3, SlotOutcome.Misfortune, "Ночь упырей",
                "На запах отравы пришли упыри. Утром не досчитались троих, ещё двое бредят.", "vampire",
                SlotEffect.Deaths(3), SlotEffect.Madness(2), SlotEffect.Army(1)),
            new SlotEvent("garbage-worm", 3, SlotOutcome.Disaster, "Мусорный червь",
                "Из недр поднялся мусорный червь. Он жрёт постройки и оставляет за собой отраву.", "leech",
                SlotEffect.Worm(40), SlotEffect.Pollute(2, 15), SlotEffect.Madness(2))
        };

        public static bool IsBad(SlotSymbol symbol)
        {
            return symbol == SlotSymbol.Skull || symbol == SlotSymbol.Poison;
        }

        public static int ClampMeter(double value)
        {
            return Math.Max(0, Math.Min(MeterMax, JsMath.Round(value)));
        }

        public static int MeterLevel(int value)
        {
            var level = 0;

            for (var index = 0; index < Zones.Count; index += 1)
                if (value >= Zones[index].From)
                    level = Zones[index].Level;

            return level;
        }

        public static MeterZone GetZone(int level)
        {
            return Zones[level];
        }

        /// <summary>Meter points for toxicity, in percent, that the tax phase leaves on a hex.</summary>
        public static int MeterGain(int hexToxicityPct)
        {
            return JsMath.Round(hexToxicityPct * MeterPerHexToxicityPct);
        }

        public static void AddMeterGain(Player player, int hexToxicityPct)
        {
            if (hexToxicityPct <= 0) return;

            player.ToxicMeter = ClampMeter(player.ToxicMeter + MeterGain(hexToxicityPct));
        }

        public static SlotEvent FindEvent(int level, SlotOutcome outcome)
        {
            for (var index = 0; index < Events.Count; index += 1)
                if (Events[index].Level == level && Events[index].Outcome == outcome)
                    return Events[index];

            throw new InvalidOperationException("No slot event for level " + level + " and outcome " + outcome);
        }

        /// <summary>
        ///     The whole spin of one player in one turn, applied to the player. Returns
        ///     <c>null</c> when the meter is below "Малые" and the slot stays off. The
        ///     same player, turn and seed always give the same spin.
        /// </summary>
        public static SlotSpin Roll(Player player, int turn, string seed)
        {
            var level = MeterLevel(player.ToxicMeter);
            if (level == 0) return null;

            var rng = Rng.FromText(seed + ":slot:" + turn + ":" + player.Id);
            var reels = RollReels(rng, level, player.ToxicMeter >= MeterMax, out var forcedReel);
            var badCount = reels.Count(IsBad);
            var outcome = (SlotOutcome)Math.Max(0, Math.Min(ReelCount, badCount));
            var slotEvent = FindEvent(level, outcome);
            var meterBefore = player.ToxicMeter;
            var lines = new List<SlotEffectLine>();

            for (var index = 0; index < slotEvent.Effects.Length; index += 1)
                ApplyEffect(player, slotEvent.Effects[index], rng, lines);

            if (lines.Count == 0) lines.Add(new SlotEffectLine("check", "Обошлось без потерь", true));

            return new SlotSpin
            {
                PlayerId = player.Id,
                Turn = turn,
                Level = level,
                Reels = reels,
                ForcedReel = forcedReel,
                BadCount = badCount,
                Outcome = outcome,
                Event = slotEvent,
                MeterBefore = meterBefore,
                MeterAfter = player.ToxicMeter,
                Lines = lines
            };
        }

        /// <summary>
        ///     The three reels. Every reel draws the same two numbers whatever it shows,
        ///     so the stream stays aligned. At a full meter one seeded reel is a skull.
        /// </summary>
        private static SlotSymbol[] RollReels(Rng rng, int level, bool isFull, out int forcedReel)
        {
            var chance = BadChanceByLevel[level];
            forcedReel = isFull ? rng.RandomInt(0, ReelCount - 1) : -1;
            var reels = new SlotSymbol[ReelCount];

            for (var index = 0; index < ReelCount; index += 1)
            {
                var isBad = rng.Next() < chance;
                var isFirstOfPair = rng.Next() < 0.5;

                if (index == forcedReel)
                    reels[index] = SlotSymbol.Skull;
                else if (isBad)
                    reels[index] = isFirstOfPair ? SlotSymbol.Skull : SlotSymbol.Poison;
                else
                    reels[index] = isFirstOfPair ? SlotSymbol.Gear : SlotSymbol.Coin;
            }

            return reels;
        }

        /// <summary>"1 житель", "2 жителя", "5 жителей".</summary>
        public static string Plural(int count, string one, string few, string many)
        {
            var mod10 = count % 10;
            var mod100 = count % 100;
            if (mod10 == 1 && mod100 != 11) return one;

            if (mod10 >= 2 && mod10 <= 4 && (mod100 < 12 || mod100 > 14)) return few;

            return many;
        }

        private static void AddResource(Player player, ResourceId resource, int delta)
        {
            player.Resources[resource] = Math.Max(0, player.Resources[resource] + delta);
        }

        /// <summary>Picks up to <paramref name="count" /> different items, seeded.</summary>
        private static List<T> PickSome<T>(Rng rng, IEnumerable<T> items, int count)
        {
            var pool = new List<T>(items);
            var picked = new List<T>();

            while (picked.Count < count && pool.Count > 0)
            {
                var index = rng.NextIndex(pool.Count);
                picked.Add(pool[index]);
                pool.RemoveAt(index);
            }

            return picked;
        }

        private static void ApplyEffect(Player player, SlotEffect effect, Rng rng, List<SlotEffectLine> lines)
        {
            switch (effect.Kind)
            {
                case SlotEffectKind.Meter:
                {
                    var drop = rng.RandomInt(effect.Min, effect.Max);
                    var next = ClampMeter(player.ToxicMeter - drop);
                    lines.Add(new SlotEffectLine("toxicity", "Шкала токсичности −" + (player.ToxicMeter - next), true));
                    player.ToxicMeter = next;

                    return;
                }

                case SlotEffectKind.Gain:
                {
                    AddResource(player, effect.Resource, effect.Amount);
                    var info = ResourceTable.Get(effect.Resource);
                    lines.Add(new SlotEffectLine(info.Icon, "+" + effect.Amount + " " + info.Label, true));

                    return;
                }

                case SlotEffectKind.Loss:
                {
                    var held = player.Resources[effect.Resource];
                    var taken = Math.Min(held, Math.Max(effect.Min, held * effect.Percent / 100));
                    if (taken <= 0) return;

                    AddResource(player, effect.Resource, -taken);
                    var info = ResourceTable.Get(effect.Resource);
                    lines.Add(new SlotEffectLine(info.Icon, "−" + taken + " " + info.Label, false));

                    return;
                }

                case SlotEffectKind.Madness:
                {
                    var moved = Math.Min(effect.Count, player.Resources[ResourceId.Population]);
                    if (moved <= 0) return;

                    // The mad leave the population: the idle first, then the workers, then the soldiers.
                    AddResource(player, ResourceId.Mad, moved);
                    Population.LosePeople(player, moved);
                    lines.Add(new SlotEffectLine("mad",
                        moved + " " + Plural(moved, "житель сошёл", "жителя сошли", "жителей сошли") + " с ума",
                        false));

                    return;
                }

                case SlotEffectKind.Deaths:
                {
                    var lost = Math.Min(effect.Count, player.Resources[ResourceId.Population]);
                    if (lost <= 0) return;

                    // The idle die first, then the workers, then the soldiers.
                    Population.LosePeople(player, lost);
                    lines.Add(new SlotEffectLine("population",
                        "−" + lost + " " + ResourceTable.Get(ResourceId.Population).Label, false));

                    return;
                }

                case SlotEffectKind.Army:
                {
                    var lost = Math.Min(effect.Count, player.Army);
                    if (lost <= 0) return;

                    // Soldiers leave the population too.
                    Population.LoseSoldiers(player, lost);
                    lines.Add(new SlotEffectLine("army", "−" + lost + " " + Plural(lost, "боец", "бойца", "бойцов"),
                        false));

                    return;
                }

                case SlotEffectKind.Pollute:
                {
                    var living = player.Hexes.FindAll(hex => hex.Toxicity < Tax.DeadToxicityPct);
                    var built = living.FindAll(hex => hex.Building.HasValue || hex.Id == player.StrongholdHexId);
                    var targets = PickSome(rng, built.Count > 0 ? built : living, effect.Hexes);
                    if (targets.Count == 0) return;

                    foreach (var hex in targets)
                        hex.Toxicity = Math.Min(Tax.DeadToxicityPct, hex.Toxicity + effect.Pct);

                    lines.Add(new SlotEffectLine("toxicity",
                        "+" + effect.Pct + "% токсичности на " + targets.Count + " " +
                        Plural(targets.Count, "гексе", "гексах", "гексах"), false));

                    return;
                }

                case SlotEffectKind.Cleanse:
                {
                    // The ids are ASCII, so ordinal order equals the prototype's localeCompare.
                    var dirty = player.Hexes
                        .Where(hex => hex.Toxicity > 0)
                        .OrderByDescending(hex => hex.Toxicity)
                        .ThenBy(hex => hex.Id, StringComparer.Ordinal)
                        .Take(effect.Hexes)
                        .ToList();
                    if (dirty.Count == 0) return;

                    foreach (var hex in dirty) hex.Toxicity = Math.Max(0, hex.Toxicity - effect.Pct);

                    lines.Add(new SlotEffectLine("toxicity",
                        "−" + effect.Pct + "% токсичности на " + dirty.Count + " " +
                        Plural(dirty.Count, "гексе", "гексах", "гексах"), true));

                    return;
                }

                default:
                {
                    ApplyWorm(player, effect, rng, lines);

                    return;
                }
            }
        }

        /// <summary>The worm. The stronghold is the island's heart and is never eaten.</summary>
        private static void ApplyWorm(Player player, SlotEffect effect, Rng rng, List<SlotEffectLine> lines)
        {
            var prey = player.Hexes.FindAll(hex => hex.Building.HasValue && hex.Id != player.StrongholdHexId);
            if (prey.Count == 0)
            {
                // Nothing to eat: the worm burrows through a living hex and poisons it.
                var living = player.Hexes.FindAll(hex => hex.Toxicity < Tax.DeadToxicityPct);
                if (living.Count == 0) return;

                var burrow = living[rng.NextIndex(living.Count)];
                burrow.Toxicity = Math.Min(Tax.DeadToxicityPct, burrow.Toxicity + effect.Pct);
                lines.Add(new SlotEffectLine("leech", "Червю нечего есть: он отравил гекс (+" + effect.Pct + "%)",
                    false));

                return;
            }

            var victim = prey[rng.NextIndex(prey.Count)];
            var label = Buildings.Get(victim.Building.Value).Label;
            victim.Building = null;
            victim.Toxicity = Math.Min(Tax.DeadToxicityPct, victim.Toxicity + effect.Pct);
            lines.Add(new SlotEffectLine("leech", "Червь сожрал: " + label + " (+" + effect.Pct + "% на гексе)",
                false));
        }
    }
}