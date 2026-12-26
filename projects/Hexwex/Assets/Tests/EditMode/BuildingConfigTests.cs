using System.Linq;
using Hexwex.Core.Catalog;
using Hexwex.Core.Economy;
using Hexwex.Core.Island;
using Hexwex.Core.Localization;
using Hexwex.Core.Model;
using Hexwex.View.Catalog;
using NUnit.Framework;
using UnityEngine;

namespace Hexwex.Core.Tests
{
    /// <summary>
    ///     The buildings come from the Ostrov config: a work shift becomes a die, the
    ///     buildings the config added stand as mocks, and the building bar is a tree.
    /// </summary>
    public sealed class BuildingConfigTests
    {
        private const string Sample = @"{
  ""format"": ""ostrov-links"",
  ""configTemplateVersion"": 7,
  ""buildings"": [
    {
      ""id"": ""survivors_outpost"",
      ""validBiomesForBuilding"": [""grassland"", ""forrest"", ""polar_desert""],
      ""production"": [
        { ""resourceId"": ""food"", ""biomes"": [""grassland""], ""values"": { ""terrible"": 1, ""bad"": 2, ""normal"": 3, ""good"": 4, ""excellent"": 5 } },
        { ""resourceId"": ""wood"", ""biomes"": null, ""values"": { ""terrible"": 0, ""bad"": 0, ""normal"": 1, ""good"": 1, ""excellent"": 2 } },
        { ""resourceId"": ""microprocessors"", ""biomes"": null, ""values"": { ""terrible"": 1, ""bad"": 1, ""normal"": 1, ""good"": 1, ""excellent"": 1 } }
      ],
      ""contamination"": { ""terrible"": 0, ""bad"": 0, ""normal"": 1, ""good"": 1, ""excellent"": 2 }
    },
    { ""id"": ""water_tower"", ""validBiomesForBuilding"": [""plains""], ""production"": [], ""contamination"": { ""terrible"": 0, ""bad"": 0, ""normal"": 0, ""good"": 0, ""excellent"": 0 } },
    { ""id"": ""observatory"", ""validBiomesForBuilding"": [""plains""], ""production"": [], ""contamination"": { ""terrible"": 0, ""bad"": 0, ""normal"": 0, ""good"": 0, ""excellent"": 0 } },
    { ""id"": ""space_elevator"", ""validBiomesForBuilding"": [], ""production"": [], ""contamination"": null }
  ],
  ""catalog"": {
    ""groups"": [
      { ""id"": ""top"", ""parent"": null, ""label"": ""Top"", ""buildings"": [""survivors_outpost""] },
      { ""id"": ""inner"", ""parent"": ""top"", ""buildings"": [""water_tower"", ""survivors_outpost""] },
      { ""id"": ""orphan"", ""parent"": ""missing"", ""buildings"": [] }
    ]
  },
  ""combat"": {}
}";

        [TearDown]
        public void ReinstallTheRealConfig()
        {
            Buildings.Install(BuildingConfigBoot.Read());
        }

        [Test]
        public void TheShippedConfigIsReadAndKnowsEveryBuilding()
        {
            var config = BuildingConfigBoot.Read();

            Assert.IsNotNull(config, "Assets/Resources/Config/buildings.json is missing or broken.");
            foreach (var building in Buildings.All)
                Assert.IsTrue(config.Buildings.Any(entry => entry.Key == building.Key), building.Key + " is not in the config.");
        }

        [Test]
        public void EachOutcomeOfAShiftIsAFaceWithItsContamination()
        {
            Buildings.Install(BuildingConfig.Parse(Sample));
            var outpost = Buildings.Get(BuildingId.SurvivorsOutpost);

            // On grassland both rows work: five food faces, then five wood faces.
            var grassland = Buildings.FacesOn(outpost, BiomeId.Grassland);
            Assert.AreEqual(10, grassland.Length);
            Assert.AreEqual(new Face(ResourceId.Food, 5, 2), grassland[4]);
            Assert.AreEqual(new Face(ResourceId.Wood, 1, 1), grassland[7]);

            // The forest has only the row without a condition.
            Assert.IsTrue(Buildings.FacesOn(outpost, BiomeId.Forrest).All(face => face.Resource == ResourceId.Wood));
            Assert.IsTrue(Buildings.CanBuildOn(outpost, BiomeId.PolarDesert));
            Assert.IsFalse(Buildings.CanBuildOn(outpost, BiomeId.Plains));
            Assert.AreEqual(ResourceId.Food, outpost.Yields);
            Assert.AreEqual(-1, Buildings.BiomeFaceIndexOn(outpost, BiomeId.Grassland));
        }

        [Test]
        public void WhatTheGameCannotUseIsReportedNotThrown()
        {
            Buildings.Install(BuildingConfig.Parse(Sample));

            Assert.IsTrue(Buildings.Warnings.Any(line => line.Contains("microprocessors")));
            Assert.IsTrue(Buildings.Warnings.Any(line => line.Contains("space_elevator")));
            // The observatory keeps the scouting die of the code.
            Assert.IsTrue(Buildings.Warnings.Any(line => line.StartsWith("observatory")));
            Assert.AreEqual(ResourceId.Scouting, Buildings.Get(BuildingId.Observatory).Yields);
            Assert.IsTrue(Buildings.Get(BuildingId.Observatory).HasDie);
        }

        [Test]
        public void ABuildingWithoutAShiftStandsButRollsNothing()
        {
            Buildings.Install(BuildingConfig.Parse(Sample));
            var tower = Buildings.Get(BuildingId.WaterTower);
            var player = new Player { Id = "p", Resources = ResourceTable.CreateStartingPool() };
            player.Hexes.Add(new HexTile
            {
                Id = "0,0", Biome = BiomeId.Plains, Building = BuildingId.WaterTower,
                Workers = Population.WorkersPerBuilding
            });

            Assert.IsTrue(tower.Mock);
            Assert.IsFalse(tower.HasDie);
            Assert.IsNull(tower.Yields);
            Assert.IsNull(HexDie.On(player, player.Hexes[0]));
            Assert.IsEmpty(TaxPlan.Roll(player, 1, "seed").Rolls);
            Assert.AreEqual(BuildingId.WaterTower, Buildings.ForBiome(BiomeId.Plains).Single(b => b.Id == BuildingId.WaterTower).Id);
            Assert.IsFalse(Buildings.ForGeneratedIsland(BiomeId.Plains).Any(building => building.Mock));
        }

        [Test]
        public void TheGroupsAreCleanedIntoOneTree()
        {
            Buildings.Install(BuildingConfig.Parse(Sample));
            var groups = Buildings.Groups;
            var top = groups.Single(group => group.Id == "top");

            Assert.AreEqual("Top", top.Label);
            // A building listed twice stays in its first group.
            CollectionAssert.AreEqual(new[] { BuildingId.WaterTower },
                groups.Single(group => group.Id == "inner").Buildings);
            // A group under a missing parent moves to the top.
            Assert.IsNull(groups.Single(group => group.Id == "orphan").Parent);
            // Every building is somewhere, the unlisted ones under "other".
            var placed = BuildingGroups.Roots(groups).SelectMany(group => BuildingGroups.BuildingsUnder(groups, group)).ToList();
            CollectionAssert.AreEquivalent(Buildings.All.Select(building => building.Id), placed);
            CollectionAssert.Contains(groups.Single(group => group.Id == BuildingGroups.OtherId).Buildings, BuildingId.Farm);
        }

        [Test]
        public void TheDefaultTreeHoldsEveryBuildingOnceAndNamesEveryGroup()
        {
            var groups = Buildings.Groups;
            var placed = BuildingGroups.Roots(groups).SelectMany(group => BuildingGroups.BuildingsUnder(groups, group)).ToList();

            CollectionAssert.AreEquivalent(Buildings.All.Select(building => building.Id), placed);
            Assert.IsFalse(groups.Any(group => group.Id == BuildingGroups.OtherId), "A building has no group.");
            foreach (var group in groups) Assert.IsTrue(Loc.Has("building_group." + group.Id), group.Id + " has no name.");
        }

        [Test]
        public void EveryBuildingHasANameAndAnIcon()
        {
            foreach (var building in Buildings.All)
            {
                Assert.IsTrue(Loc.Has("building." + building.Key + ".name"), building.Key + " has no name.");
                Assert.IsNotNull(Resources.Load<Texture2D>("Icons/" + building.ArtName), building.ArtName + " has no icon.");
            }
        }

        [Test]
        public void TheConfigVersionIsRead()
        {
            Assert.AreEqual(7, BuildingConfig.Parse(Sample).Version);
            Assert.Throws<System.FormatException>(() => BuildingConfig.Parse("{\"format\": \"other\"}"));
        }
    }
}
