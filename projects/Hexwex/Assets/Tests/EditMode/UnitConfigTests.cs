using System.Linq;
using Hexwex.Core.Battle;
using Hexwex.View.Catalog;
using NUnit.Framework;

namespace Hexwex.Core.Tests
{
    /// <summary>The combat stats come from the Ostrov config, in hex steps and seconds.</summary>
    public sealed class UnitConfigTests
    {
        private const string Sample = @"{
            ""format"": ""ostrov-links"",
            ""combat"": { ""units"": [
                { ""id"": ""militia"", ""damage"": 7, ""range"": 150, ""attackSpeed"": 120, ""hp"": 99, ""speed"": 250, ""movement"": ""foot"" },
                { ""id"": ""wolf"", ""damage"": 3, ""attackSpeed"": 0, ""hp"": 50, ""range"": 100, ""speed"": 100, ""movement"": ""air"" },
                { ""id"": ""dragon"", ""damage"": 1, ""range"": 100, ""attackSpeed"": 60, ""hp"": 1, ""speed"": 1, ""movement"": ""air"" }
            ] }
        }";

        [TearDown]
        public void RestoreTheRealConfig()
        {
            Units.Install(BuildingConfigBoot.ReadUnits());
        }

        [Test]
        public void TheStatsTurnIntoHexStepsAndSeconds()
        {
            Units.Install(UnitConfig.Parse(Sample));
            var militia = Units.Get("militia");

            Assert.AreEqual(99, militia.Hp);
            Assert.AreEqual(7, militia.Damage);
            Assert.AreEqual(0.5, militia.Cooldown, 1e-9);
            Assert.AreEqual(1.5, militia.Range, 1e-9);
            Assert.AreEqual(2.5, militia.Speed, 1e-9);
            // What the config does not know stays.
            Assert.AreEqual(1, militia.Upkeep);
            Assert.AreEqual(Projectile.None, militia.Projectile);
        }

        [Test]
        public void ABrokenStatKeepsTheNumberOfTheCodeAndWarns()
        {
            Units.Install(UnitConfig.Parse(Sample));
            var wolf = Units.GetEnemy("wolf");

            Assert.AreEqual(50, wolf.Hp);
            Assert.AreEqual(0.8, wolf.Cooldown, 1e-9);
            Assert.IsTrue(wolf.Flying);
            Assert.IsTrue(Units.Warnings.Any(warning => warning.StartsWith("wolf.attackSpeed")));
            Assert.IsTrue(Units.Warnings.Any(warning => warning.StartsWith("dragon")));
            // A unit the config leaves out keeps the stats of the code.
            Assert.AreEqual(110, Units.Get("knight").Hp);
        }

        [Test]
        public void WithoutAConfigTheStatsOfTheCodeStand()
        {
            Units.Install(null);

            Assert.AreEqual(30, Units.Get("militia").Hp);
            Assert.IsEmpty(Units.Warnings);
            Assert.IsNull(UnitConfig.Parse("{\"format\": \"ostrov-links\", \"buildings\": []}"));
        }

        [Test]
        public void EveryUnitOfTheGameHasItsStatsInTheRealConfig()
        {
            var config = BuildingConfigBoot.ReadUnits();
            Assert.IsNotNull(config, "Assets/Resources/Config/buildings.json has no combat part.");
            Units.Install(config);

            foreach (var unit in Units.All.Cast<Combatant>().Concat(Units.Enemies))
            {
                var entry = config.Units.Single(row => row.Key == unit.Key);
                Assert.AreEqual(entry.Hp, unit.Hp, unit.Key);
                Assert.AreEqual(entry.Damage, unit.Damage, unit.Key);
                Assert.AreEqual(entry.AttackSpeed.Value, 60 / unit.Cooldown, 1e-6, unit.Key);
                Assert.AreEqual(entry.Range.Value, unit.Range * 100, 1e-6, unit.Key);
                Assert.AreEqual(entry.Speed.Value, unit.Speed * 100, 1e-6, unit.Key);
                Assert.AreEqual(entry.Movement == "air", unit.Flying, unit.Key);
            }
        }
    }
}
