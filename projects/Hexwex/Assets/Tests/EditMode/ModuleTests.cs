using System.Collections.Generic;
using System.Linq;
using Hexwex.Core.Battle;
using Hexwex.Core.Battle.Level;
using Hexwex.Core.Battle.Sim;
using Hexwex.Core.Catalog;
using Hexwex.Core.Common;
using Hexwex.Core.Economy;
using Hexwex.Core.Island;
using Hexwex.Core.Localization;
using Hexwex.Core.Model;
using Hexwex.Core.Session;
using Hexwex.View.Catalog;
using NUnit.Framework;
using UnityEngine;

namespace Hexwex.Core.Tests
{
    /// <summary>The modules: their config, the slots of a building, and what each module changes.</summary>
    public sealed class ModuleTests
    {
        private static readonly BuildingId[] Needed =
        {
            BuildingId.SurvivorsOutpost, BuildingId.Sawmill, BuildingId.Mine, BuildingId.University, BuildingId.Forge
        };

        [TearDown]
        public void ReinstallTheRealConfig()
        {
            Modules.Install(BuildingConfigBoot.ReadModules());
        }

        private static HexTile Tile(BuildingId? building, int q, int r, params ModuleId[] modules)
        {
            var hex = new HexTile
            {
                Id = HexMath.HexId(q, r), Q = q, R = r, Biome = BiomeId.Plains, Building = building,
                Workers = building.HasValue ? Population.WorkersPerBuilding : 0
            };
            hex.Modules.AddRange(modules);

            return hex;
        }

        private static Player Islander(params HexTile[] hexes)
        {
            var player = new Player { Id = "p", Nickname = "p", Resources = ResourceTable.CreateStartingPool() };
            player.Hexes.AddRange(hexes);

            return player;
        }

        /// <summary>A game in its first build phase: a village to put modules in, and every building a module may ask for.</summary>
        private static GameSession Game(out HexTile village)
        {
            var session = new GameSession("Mom010");
            session.PlaceStronghold("0,0");
            session.StartGame();
            var human = session.Human;
            foreach (var id in new[] { ResourceId.Stone, ResourceId.Wood, ResourceId.Hammers, ResourceId.Population })
                human.Resources[id] = 50;

            var free = human.Hexes.Where(hex => hex.Id != "0,0").ToList();
            foreach (var hex in free) hex.Building = null;
            village = free[0];
            village.Building = BuildingId.Village;
            village.Workers = Population.WorkersPerBuilding;
            for (var index = 0; index < Needed.Length; index += 1) free[index + 1].Building = Needed[index];

            return session;
        }

        private static int Paid(IEnumerable<TaxPayout> payouts, ResourceId resource)
        {
            return payouts.Where(payout => payout.Resource == resource).Sum(payout => payout.Amount);
        }

        private static List<TaxPayout> Payouts(Player player)
        {
            return TaxPlan.Roll(player, 1, "seed").Payouts(player, TechEffects.None);
        }

        /* ---------- the config ---------- */

        [Test]
        public void TheShippedConfigDescribesEveryModule()
        {
            var config = BuildingConfigBoot.ReadModules();

            Assert.IsNotNull(config, "Assets/Resources/Config/modules.json is missing or broken.");
            CollectionAssert.AreEquivalent(Modules.All.Select(module => module.Id), config.Modules.Select(module => module.Id));
            Assert.AreEqual(3, Modules.SlotsPerBuilding);
            // Only the electricity of the dynamo is not in the game yet.
            CollectionAssert.AreEqual(new[] { ModuleId.Dynamo }, Modules.All.Where(module => module.Mock).Select(module => module.Id));
            Assert.AreEqual(1, Modules.Warnings.Count);
            StringAssert.Contains("electricity", Modules.Warnings[0]);
        }

        [Test]
        public void EveryModuleHasItsTextsAndAnIcon()
        {
            foreach (var module in Modules.All)
            {
                Assert.IsTrue(Loc.Has("module." + module.Key + ".name"), module.Key + " has no name.");
                Assert.IsTrue(Loc.Has("module." + module.Key + ".description"), module.Key + " has no description.");
                Assert.IsNotNull(Resources.Load<Texture2D>("Icons/" + module.ArtName), module.ArtName + " has no icon.");
            }
        }

        [Test]
        public void WhatTheConfigGetsWrongIsReportedNotThrown()
        {
            var config = ModuleConfig.Parse(@"{ ""format"": ""hexwex-modules"", ""slotsPerBuilding"": 2, ""modules"": [
                { ""id"": ""teleport"" },
                { ""id"": ""greenhouse"", ""income"": { ""food"": -1 }, ""requires"": [""moon_base""] },
                { ""id"": ""greenhouse"" },
                { ""id"": ""turret"", ""attack"": { ""damage"": 5 } } ] }");

            Assert.AreEqual(2, config.Modules.Count);
            Assert.AreEqual(2, config.SlotsPerBuilding);
            Assert.AreEqual(5, config.Warnings.Count, string.Join("; ", config.Warnings));
            Assert.IsTrue(config.Modules.All(module => module.Mock));
            Assert.Throws<System.FormatException>(() => ModuleConfig.Parse("{\"format\": \"other\"}"));
        }

        /* ---------- the slots ---------- */

        [Test]
        public void InstallingPaysThePriceAndTakesASlot()
        {
            var session = Game(out var village);
            var cost = Modules.Get(ModuleId.SawFrame).Cost;

            Assert.IsTrue(session.InstallModule(village.Id, ModuleId.SawFrame));

            CollectionAssert.AreEqual(new[] { ModuleId.SawFrame }, village.Modules);
            Assert.AreEqual(50 - cost.Stone, session.Human.Resources[ResourceId.Stone]);
            Assert.AreEqual(50 - cost.Wood, session.Human.Resources[ResourceId.Wood]);
            Assert.AreEqual(50 - cost.Hammers, session.Human.Resources[ResourceId.Hammers]);
        }

        [Test]
        public void ABuildingHoldsOneOfAKindAndNoMoreThanItsSlots()
        {
            var session = Game(out var village);

            Assert.IsTrue(session.InstallModule(village.Id, ModuleId.Greenhouse));
            Assert.IsFalse(session.InstallModule(village.Id, ModuleId.Greenhouse));
            Assert.IsTrue(session.InstallModule(village.Id, ModuleId.SawFrame));
            Assert.IsTrue(session.InstallModule(village.Id, ModuleId.StoneCrusher));
            Assert.IsFalse(session.InstallModule(village.Id, ModuleId.Turret));
            Assert.AreEqual(3, village.Modules.Count);

            Assert.IsTrue(session.RemoveModule(village.Id, ModuleId.SawFrame));
            Assert.IsTrue(session.InstallModule(village.Id, ModuleId.Turret));
            CollectionAssert.AreEqual(new[] { ModuleId.Greenhouse, ModuleId.StoneCrusher, ModuleId.Turret }, village.Modules);
        }

        [Test]
        public void ARefusalSaysWhyAndCostsNothing()
        {
            var session = Game(out var village);
            var human = session.Human;
            var notices = new List<string>();
            session.Notice += notices.Add;

            // The mad build theirs themselves, and there is no electricity yet.
            Assert.IsFalse(session.InstallModule(village.Id, ModuleId.HedonisticParadise));
            Assert.IsFalse(session.InstallModule(village.Id, ModuleId.Dynamo));
            // An empty hex and the stronghold have no slots.
            Assert.IsFalse(session.InstallModule("0,0", ModuleId.Greenhouse));
            // A forge rolls nothing for a resonator to add to.
            var forge = human.Hexes.First(hex => hex.Building == BuildingId.Forge);
            Assert.IsFalse(session.InstallModule(forge.Id, ModuleId.Resonator));
            // Without the forge there is no turret.
            forge.Building = null;
            Assert.IsFalse(session.InstallModule(village.Id, ModuleId.Turret));
            StringAssert.Contains(Buildings.Get(BuildingId.Forge).Label, notices.Last());
            human.Resources[ResourceId.Wood] = 0;
            Assert.IsFalse(session.InstallModule(village.Id, ModuleId.Greenhouse));

            Assert.AreEqual(6, notices.Count);
            Assert.IsEmpty(village.Modules);
            Assert.AreEqual(50, human.Resources[ResourceId.Stone]);
        }

        [Test]
        public void ModulesChangeOnlyInTheBuildPhase()
        {
            var session = Game(out var village);
            session.InstallModule(village.Id, ModuleId.Greenhouse);
            session.EndPhase();

            Assert.AreEqual(Phase.Tax, session.Phase);
            Assert.IsFalse(session.InstallModule(village.Id, ModuleId.SawFrame));
            Assert.IsFalse(session.RemoveModule(village.Id, ModuleId.Greenhouse));
            CollectionAssert.AreEqual(new[] { ModuleId.Greenhouse }, village.Modules);
        }

        [Test]
        public void TheModulesGoWithTheBuilding()
        {
            var session = Game(out var village);
            session.InstallModule(village.Id, ModuleId.Greenhouse);

            Assert.IsTrue(session.Demolish(village.Id));
            Assert.IsEmpty(village.Modules);
            village.Building = BuildingId.Village;
            Assert.IsEmpty(village.Modules);
        }

        /* ---------- the economy ---------- */

        [TestCase(ModuleId.Greenhouse, ResourceId.Food)]
        [TestCase(ModuleId.SawFrame, ResourceId.Wood)]
        [TestCase(ModuleId.StoneCrusher, ResourceId.Stone)]
        [TestCase(ModuleId.AssemblyShop, ResourceId.Hammers)]
        public void AProductionModuleAddsItsResourceToTheBuilding(ModuleId id, ResourceId resource)
        {
            var bare = Payouts(Islander(Tile(BuildingId.Village, 0, 0)));
            var improved = Payouts(Islander(Tile(BuildingId.Village, 0, 0, id)));
            var module = Modules.Get(id);

            Assert.AreEqual(0, Paid(bare, resource));
            Assert.Greater(Paid(improved, resource), 0);
            Assert.AreEqual(module.Income.Single().Amount, Paid(improved, resource));
            // The village's own roll is the same.
            Assert.AreEqual(Paid(bare, ResourceId.Population), Paid(improved, ResourceId.Population));
            Assert.AreEqual(bare.Sum(line => line.Toxicity) + module.Contamination * Tax.ToxicityPerFacePointPct,
                improved.Sum(line => line.Toxicity));
        }

        [Test]
        public void ABuildingWithoutADieStillGetsTheIncomeOfItsModule()
        {
            Assert.AreEqual(2, Paid(Payouts(Islander(Tile(BuildingId.Forge, 0, 0, ModuleId.Greenhouse))), ResourceId.Food));
        }

        [Test]
        public void ModulesStopWithoutWorkersAndOnPoisonedGround()
        {
            var idle = Tile(BuildingId.Village, 0, 0, ModuleId.Greenhouse, ModuleId.Turret, ModuleId.Tripwire);
            idle.Workers = 0;
            Assert.IsEmpty(Payouts(Islander(idle)));
            Assert.IsNull(ModuleRules.AttackOn(idle));
            Assert.IsNull(ModuleRules.MineOn(idle));

            var toxic = Tile(BuildingId.Village, 0, 0, ModuleId.Greenhouse, ModuleId.SawFrame);
            toxic.Toxicity = Tax.FoodBlockedToxicityPct;
            var payouts = Payouts(Islander(toxic));
            Assert.AreEqual(0, Paid(payouts, ResourceId.Food));
            Assert.AreEqual(1, Paid(payouts, ResourceId.Wood));
        }

        [Test]
        public void TheConverterTurnsTheContaminationOfModulesOff()
        {
            var payouts = Payouts(Islander(Tile(BuildingId.Village, 0, 0, ModuleId.SawFrame), Tile(BuildingId.Converter, 1, 0)));

            Assert.AreEqual(2, Paid(payouts, ResourceId.Wood));
            Assert.AreEqual(0, payouts.Sum(payout => payout.Toxicity));
        }

        [Test]
        public void ResonatorsAddToTheRollForEachNeighbourThatHasOne()
        {
            var center = Tile(BuildingId.Village, 0, 0, ModuleId.Resonator);
            var near = Tile(BuildingId.Village, 1, 0, ModuleId.Resonator);
            var alsoNear = Tile(BuildingId.Village, 0, 1, ModuleId.Resonator);
            var silent = Tile(BuildingId.Village, -1, 0);
            var far = Tile(BuildingId.Village, 0, -3, ModuleId.Resonator);
            var player = Islander(center, near, alsoNear, silent, far);

            Assert.AreEqual(2, ModuleRules.SynergyOn(player, center));
            Assert.AreEqual(0, ModuleRules.SynergyOn(player, silent));
            Assert.AreEqual(0, ModuleRules.SynergyOn(player, far));

            var plan = TaxPlan.Roll(player, 1, "seed");
            var roll = plan.FindRoll(center.Id);
            var paid = plan.Payouts(player, TechEffects.None).Single(payout => payout.HexId == center.Id);
            Assert.AreEqual(roll.Faces[roll.ChosenIndex].Amount + 2, paid.Amount);

            // A neighbour that stands idle does not resonate.
            near.Workers = 0;
            Assert.AreEqual(1, ModuleRules.SynergyOn(player, center));
        }

        [Test]
        public void TheModulesPayThroughAWholeTaxPhase()
        {
            var session = Game(out var village);
            session.InstallModule(village.Id, ModuleId.Greenhouse);
            session.InstallModule(village.Id, ModuleId.SawFrame);
            var wood = session.Human.Resources[ResourceId.Wood];
            session.EndPhase();
            session.EndPhase();

            var lines = session.LastPayouts.Where(payout => payout.HexId == village.Id).ToList();
            Assert.AreEqual(2, Paid(lines, ResourceId.Food));
            Assert.AreEqual(2, Paid(lines, ResourceId.Wood));
            Assert.Greater(session.Human.Resources[ResourceId.Wood], wood);
        }

        /* ---------- the module of the mad ---------- */

        [Test]
        public void TheMadBuildTheirModuleOnlyInAFreeSlotAndNeverInTheGhetto()
        {
            var village = Tile(BuildingId.Village, 0, 0);
            var full = Tile(BuildingId.Village, 1, 0, ModuleId.Greenhouse, ModuleId.SawFrame, ModuleId.StoneCrusher);
            var ghetto = Tile(BuildingId.CyberpsychoGhetto, 2, 0);
            var player = Islander(village, full, ghetto, Tile(null, 3, 0));

            // Nobody is mad: nothing is built.
            Assert.AreEqual(0, ModuleRules.WildChance(player));
            Assert.IsEmpty(ModuleRules.GrowWild(player, Rng.FromText("a")));

            // 3 mad in 3 buildings among 4 people, times the coefficient 2.
            player.Resources[ResourceId.Mad] = 3;
            player.Resources[ResourceId.Population] = 1;
            Assert.AreEqual(0.5, ModuleRules.WildChance(player), 1e-9);

            var rng = Rng.FromText("a");
            for (var turn = 0; turn < 50; turn += 1) ModuleRules.GrowWild(player, rng);

            CollectionAssert.AreEqual(new[] { ModuleId.HedonisticParadise }, village.Modules);
            Assert.AreEqual(3, full.Modules.Count);
            Assert.IsEmpty(ghetto.Modules);
        }

        [Test]
        public void TheModuleOfTheMadPoisonsEvenAnIdleBuildingUntilPowerBreaksItUp()
        {
            var session = Game(out var village);
            village.Modules.Add(ModuleId.HedonisticParadise);
            village.Workers = 0;
            var toxicity = Payouts(session.Human).Where(payout => payout.HexId == village.Id).Sum(payout => payout.Toxicity);
            Assert.AreEqual(Modules.Get(ModuleId.HedonisticParadise).Contamination * Tax.ToxicityPerFacePointPct, toxicity);

            session.Human.Resources[ResourceId.Power] = Modules.DisperseCost - 1;
            Assert.IsFalse(session.RemoveModule(village.Id, ModuleId.HedonisticParadise));
            session.Human.Resources[ResourceId.Power] = Modules.DisperseCost;
            Assert.IsTrue(session.RemoveModule(village.Id, ModuleId.HedonisticParadise));
            Assert.AreEqual(0, session.Human.Resources[ResourceId.Power]);
            Assert.IsEmpty(village.Modules);
        }

        /* ---------- the battle ---------- */

        /// <summary>One building without a stronghold, and one monster set down on the hex beside it.</summary>
        private static CleanupSim Siege(string monster, params ModuleId[] modules)
        {
            var player = Islander(Tile(BuildingId.Village, 0, 0, modules), Tile(null, 1, 0));
            var level = CleanupLevel.Create(
                new LevelSetup { Player = player, Turn = 1, IslandCount = 1, CellBiome = BiomeId.Plains, Roster = new List<Unit>() },
                Rng.FromText("level"));
            level.Growth = 1;
            level.Islands[1].Garrison = new List<Enemy> { Units.GetEnemy(monster) };
            var sim = CleanupSim.Create(level, 7);
            var foe = sim.Units.Single(unit => unit.Side == CleanupSide.Enemy);
            var home = sim.PlayerIsland;
            if (foe.Node >= 0)
            {
                foe.Node = home.Nodes[1];
                foe.Lx = home.Body.LocalX[1];
                foe.Ly = home.Body.LocalY[1];
            }

            foe.X = home.Body.X + home.Body.LocalX[1];
            foe.Y = home.Body.Y + home.Body.LocalY[1];

            return sim;
        }

        private static double FoeHp(CleanupSim sim)
        {
            return sim.Units.Where(unit => unit.Side == CleanupSide.Enemy).Sum(unit => unit.Hp);
        }

        [Test]
        public void ATurretShootsAndABareBuildingDoesNot()
        {
            var bare = Siege("wolf");
            var armed = Siege("wolf", ModuleId.Turret);
            var start = FoeHp(bare);
            for (var tick = 0; tick < CleanupSim.TickHz * 4; tick += 1)
            {
                bare.Step();
                armed.Step();
            }

            Assert.AreEqual(start, FoeHp(bare));
            Assert.Less(FoeHp(armed), start);
        }

        [Test]
        public void ATripwireGoesOffOnceUnderAGroundEnemy()
        {
            var sim = Siege("wolf", ModuleId.Tripwire);
            var start = FoeHp(sim);
            var trips = 0;
            for (var tick = 0; tick < CleanupSim.TickHz * 4; tick += 1)
            {
                sim.Step();
                trips += sim.DrainEvents().Count(simEvent => simEvent.Type == SimEventType.Tripped);
            }

            Assert.AreEqual(1, trips);
            Assert.AreEqual(start - Modules.Get(ModuleId.Tripwire).Mine.Damage, FoeHp(sim), 1e-6);
        }

        [Test]
        public void AFlyerDoesNotSetTheTripwireOff()
        {
            var sim = Siege("bat", ModuleId.Tripwire);
            var start = FoeHp(sim);
            for (var tick = 0; tick < CleanupSim.TickHz * 4; tick += 1) sim.Step();

            Assert.AreEqual(start, FoeHp(sim));
        }
    }
}
