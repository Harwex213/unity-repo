using System.Collections.Generic;
using System.IO;
using System.Linq;
using System.Text.RegularExpressions;
using Hexwex.Core.Battle;
using Hexwex.Core.Catalog;
using Hexwex.Core.Economy.Slot;
using Hexwex.Core.Globe;
using Hexwex.Core.Localization;
using Hexwex.Core.Session;
using Hexwex.View.Localization;
using NUnit.Framework;
using UnityEngine;

namespace Hexwex.Core.Tests
{
    /// <summary>
    ///     The game's text lives in the tables, not in the code: no Russian literal in
    ///     production scripts, every key the code asks for exists, and translations
    ///     match the source.
    /// </summary>
    public sealed class LocalizationTests
    {
        private static readonly Regex RussianLiteral = new Regex("\"[^\"]*[Ѐ-ӿ][^\"]*\"");
        // A whole key: the literal is the entire first argument. "biome." + Key is built at run time; the catalog test covers it.
        private static readonly Regex KeyCall = new Regex("Loc\\.(T|F|Count)\\(\\s*\"([^\"]+)\"\\s*[,)]");
        private static readonly Regex Placeholder = new Regex("\\{\\d+\\}");

        private static string Scripts => Path.Combine(Path.GetDirectoryName(Application.dataPath), "Assets/Scripts");

        private static IEnumerable<(string path, int line, string text)> ScriptLines()
        {
            foreach (var path in Directory.GetFiles(Scripts, "*.cs", SearchOption.AllDirectories))
            {
                var lines = File.ReadAllLines(path);
                for (var index = 0; index < lines.Length; index++)
                    yield return (path.Substring(Scripts.Length + 1).Replace('\\', '/'), index + 1, lines[index]);
            }
        }

        private static HashSet<string> SourceKeys => new HashSet<string>(Loc.Table.KeysOf(Loc.SourceLanguage));

        [TearDown]
        public void ReloadTables()
        {
            Loc.Install(LocBoot.ReadTables(), Loc.SourceLanguage);
        }

        [Test]
        public void ProductionCodeHasNoRussianLiterals()
        {
            // Comments and debug logs may stay in any language; the player never sees them.
            var wrong = ScriptLines()
                .Where(entry => !entry.text.TrimStart().StartsWith("//") && !entry.text.Contains("Debug.Log") &&
                                RussianLiteral.IsMatch(entry.text))
                .Select(entry => entry.path + ":" + entry.line)
                .ToList();

            Assert.IsEmpty(wrong, "Move these texts to Assets/Resources/Localization: " + string.Join(", ", wrong));
        }

        [Test]
        public void EveryKeyTheCodeAsksForHasRussianText()
        {
            var keys = SourceKeys;
            var missing = new List<string>();
            foreach (var entry in ScriptLines().Where(entry => !entry.text.TrimStart().StartsWith("//")))
            foreach (Match call in KeyCall.Matches(entry.text))
            {
                var key = call.Groups[2].Value;
                var needed = call.Groups[1].Value == "Count"
                    ? new[] { key + ".one", key + ".few", key + ".many" }
                    : new[] { key };
                missing.AddRange(needed.Where(each => !keys.Contains(each)).Select(each => each + " (" + entry.path + ":" + entry.line + ")"));
            }

            Assert.IsEmpty(missing, "No Russian text for: " + string.Join(", ", missing));
        }

        [Test]
        public void EveryCatalogTextResolves()
        {
            var texts = new List<string>();
            foreach (var faction in Factions.All)
            {
                texts.AddRange(new[] { faction.Name, faction.Tagline, faction.Summary, faction.Strength, faction.Weakness });
                texts.AddRange(faction.Lore);
            }

            texts.Add(Factions.NexusArcologyName);
            texts.AddRange(Biomes.All.SelectMany(biome => new[] { biome.Label, biome.Description }));
            texts.AddRange(Buildings.All.Select(building => building.Label));
            texts.AddRange(Modules.All.SelectMany(module => new[] { module.Label, module.Description }));
            texts.AddRange(Techs.All.SelectMany(tech => new[] { tech.Label, tech.Description }));
            texts.AddRange(ResourceTable.All.SelectMany(resource => new[] { resource.Label, resource.Feeds }));
            texts.AddRange(Units.All.Select(unit => unit.Label));
            texts.AddRange(Units.Enemies.Select(enemy => enemy.Label));
            texts.AddRange(ToxicSlot.Zones.SelectMany(zone => new[] { zone.Label, zone.Status }));
            texts.AddRange(ToxicSlot.Events.SelectMany(slotEvent => new[] { slotEvent.Title, slotEvent.Text }));
            texts.AddRange(System.Enum.GetValues(typeof(SlotOutcome)).Cast<SlotOutcome>().Select(ToxicSlot.OutcomeLabel));
            texts.AddRange(System.Enum.GetValues(typeof(TrailEventId)).Cast<TrailEventId>()
                .Select(id => new TrailEvent(id)).SelectMany(trail => new[] { trail.Title, trail.Text }));
            texts.AddRange(Guide.Steps.SelectMany(step => new[] { step.Title, step.Text }));

            Assert.IsEmpty(texts.Where(text => text.StartsWith("[")).ToList(), "Missing: " + string.Join(", ", Loc.Missing));
        }

        [Test]
        public void TranslationsMatchTheRussianKeysAndPlaceholders()
        {
            var source = SourceKeys;
            var problems = new List<string>();
            foreach (var language in Loc.Table.Languages.Where(language => language != Loc.SourceLanguage))
            foreach (var key in Loc.Table.KeysOf(language))
            {
                if (!source.Contains(key))
                {
                    problems.Add(language + ": " + key + " is not in Russian");
                    continue;
                }

                Loc.Table.TryGet(language, key, out var translated);
                Loc.Table.TryGet(Loc.SourceLanguage, key, out var original);
                var want = string.Join(",", Placeholder.Matches(original).Cast<Match>().Select(m => m.Value).Distinct().OrderBy(m => m));
                var have = string.Join(",", Placeholder.Matches(translated).Cast<Match>().Select(m => m.Value).Distinct().OrderBy(m => m));
                if (want != have) problems.Add(language + ": " + key + " has " + have + ", Russian has " + want);
            }

            Assert.IsEmpty(problems, string.Join("; ", problems));
        }

        [Test]
        public void TheCsvReaderKeepsQuotesCommasAndLineBreaks()
        {
            var rows = StringTable.ParseCsv("key,ru\r\na,\"x, \"\"y\"\"\nz\"\r\nb,plain\r\n");

            Assert.AreEqual(3, rows.Count);
            Assert.AreEqual("x, \"y\"\nz", rows[1][1]);
            Assert.AreEqual("plain", rows[2][1]);
        }

        [Test]
        public void RussianCountsTakeTheirForm()
        {
            var expected = new Dictionary<long, string>
            {
                { 0, "many" }, { 1, "one" }, { 2, "few" }, { 4, "few" }, { 5, "many" }, { 11, "many" },
                { 12, "many" }, { 14, "many" }, { 21, "one" }, { 22, "few" }, { 25, "many" }, { 111, "many" }, { 101, "one" }
            };
            foreach (var pair in expected) Assert.AreEqual(pair.Value, Loc.PluralForm("ru", pair.Key), "n = " + pair.Key);

            Assert.AreEqual("one", Loc.PluralForm("en", 1));
            Assert.AreEqual("many", Loc.PluralForm("en", 2));
        }

        [Test]
        public void AMissingTextFallsBackToRussianThenToItsKey()
        {
            var table = new StringTable();
            table.AddCsv("key,ru,en\ngreeting,Привет,\nbye,Пока,Bye\nn.one,{0} гекс,{0} hex\nn.few,{0} гекса,\nn.many,{0} гексов,{0} hexes\n", "test");
            Loc.Install(table, "en");

            Assert.AreEqual("Привет", Loc.T("greeting"));
            Assert.AreEqual("Bye", Loc.T("bye"));
            Assert.AreEqual("[nope]", Loc.T("nope"));
            CollectionAssert.Contains(Loc.Missing, "nope");
            Assert.AreEqual("3 hexes", Loc.Count("n", 3));

            Loc.SetLanguage("ru");
            Assert.AreEqual("3 гекса", Loc.Count("n", 3));
            Assert.AreEqual("5 гексов", Loc.Count("n", 5));
        }

        [Test]
        public void TwoTablesCannotDefineTheSameKey()
        {
            var table = new StringTable();
            table.AddCsv("key,ru\na,1\n", "first");

            Assert.Throws<System.FormatException>(() => table.AddCsv("key,ru\na,2\n", "second"));
        }

        [Test]
        public void EveryLanguageColumnIsOfferedAndNamesItself()
        {
            var table = LocBoot.ReadTables();

            // A column counts even while it is still empty, so the menu can offer it.
            CollectionAssert.IsSupersetOf(table.Languages, new[] { "ru", "en" });
            foreach (var language in table.Languages)
                Assert.IsTrue(table.TryGet(language, "language.name", out _), language + " has no language.name");
        }

        [Test]
        public void EnumKeysAreSnakeCase()
        {
            Assert.AreEqual("heavy_stables", Loc.KeyOf(TechId.HeavyStables));
            Assert.AreEqual("spears", Loc.KeyOf(TechId.Spears));
        }
    }
}
