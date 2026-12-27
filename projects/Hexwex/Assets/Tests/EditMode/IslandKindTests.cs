using System.Collections.Generic;
using System.IO;
using System.Linq;
using Hexwex.Core.Battle.Level;
using Hexwex.Core.Catalog;
using Hexwex.Core.Common;
using Hexwex.Core.Island.Forge;
using Hexwex.Core.Model;
using Hexwex.View.Island;
using NUnit.Framework;

namespace Hexwex.Core.Tests
{
    /// <summary>The generator's player and enemy islands: strongholds, fair starts, garrisons, shapes and climate.</summary>
    public sealed class IslandKindTests
    {
        private const int Samples = 40;

        private static IslandRecipe PlayerRecipe()
        {
            return new IslandRecipe { Name = "Игрок", Kind = IslandKind.Player, Count = Samples, Size = 30, FairStart = 3, Naturalness = 0.8 };
        }

        private static IslandRecipe EnemyRecipe(int tier)
        {
            return new IslandRecipe { Name = "Враг", Kind = IslandKind.Enemy, Count = Samples, RequireBuildable = false, Enemy = { Tier = tier } };
        }

        private static List<ForgedIsland> Generate(params IslandRecipe[] recipes)
        {
            IslandSetSpec spec = new IslandSetSpec { Seed = "kinds" };
            spec.Recipes.AddRange(recipes);

            return IslandForge.Generate(spec);
        }

        private static string Describe(ForgedIsland island)
        {
            return string.Join("|", island.Name, island.Kind, island.StrongholdHexId, island.Tier, island.Behavior,
                string.Join(" ", island.Garrison),
                string.Join(" ", island.Structures.Select(structure => structure.Kind + "@" + structure.HexId)),
                string.Join(" ", island.Hexes.Select(hex => hex.Id + ":" + hex.Biome + ":" + hex.Toxicity + ":" + hex.Building)));
        }

        [Test]
        public void EveryShapeGrowsOnePieceOfTheRightSize([Values] IslandShape shape, [Values(1, 12, 40, 200)] int size)
        {
            for (int sample = 0; sample < 5; sample += 1)
            {
                List<Axial> cells = IslandForge.Outline(size, 0.6, Rng.FromText("shape" + sample), shape);

                Assert.AreEqual(size, cells.Distinct().Count());
                Assert.IsTrue(HexMath.IsConnected(cells));
            }
        }

        [Test]
        public void ALongIslandReachesFartherThanARoundOne()
        {
            // The steps between the two farthest hexes.
            double Length(IslandShape shape)
            {
                return Enumerable.Range(0, 20).Average(sample =>
                {
                    List<Axial> cells = IslandForge.Outline(40, 0.6, Rng.FromText("length" + sample), shape);

                    return cells.Max(a => cells.Max(b => HexMath.Distance(a.Q, a.R, b.Q, b.R)));
                });
            }

            Assert.Greater(Length(IslandShape.Long), Length(IslandShape.Blob) * 1.3);
        }

        [Test]
        public void EveryFigureHasALongerShoreThanABlob([Values(IslandShape.Long, IslandShape.Crescent, IslandShape.Peninsulas, IslandShape.Twin)] IslandShape figure)
        {
            double Shore(IslandShape shape)
            {
                return Enumerable.Range(0, 20).Average(sample =>
                {
                    HashSet<Axial> cells = new HashSet<Axial>(IslandForge.Outline(40, 0.8, Rng.FromText("shore" + sample), shape));

                    return cells.Sum(cell => HexMath.Neighbors(cell.Q, cell.R).Count(neighbor => !cells.Contains(neighbor)));
                });
            }

            Assert.Greater(Shore(figure), Shore(IslandShape.Blob) * 1.1);
        }

        [Test]
        public void APlayerStartsWithEnoughOfEachKindOfLandCloseBy([Values] IslandShape shape)
        {
            IslandRecipe recipe = PlayerRecipe();
            recipe.Shape = shape;

            foreach (ForgedIsland island in Generate(recipe))
            {
                Assert.IsTrue(island.Hexes.Exists(hex => hex.Id == island.StrongholdHexId), island.Name);
                Assert.IsTrue(FairStart.Count(island.Hexes, island.StrongholdHexId).All(count => count >= 3), island.Name);
            }
        }

        [Test]
        public void AFairStartKeepsExactAmountsWhenTheyHaveEnough()
        {
            IslandRecipe recipe = PlayerRecipe();
            recipe.Mode = BiomeAmountMode.Count;
            recipe.Biomes = new int[Biomes.All.Count];
            recipe.Biomes[(int)BiomeId.Desert] = 18;
            recipe.Biomes[(int)BiomeId.Mountains] = 4;
            recipe.Biomes[(int)BiomeId.Forrest] = 4;
            recipe.Biomes[(int)BiomeId.Plains] = 4;

            foreach (ForgedIsland island in Generate(recipe))
            {
                CollectionAssert.AreEqual(recipe.Biomes, island.BiomeCounts());
            }
        }

        [Test]
        public void TheStrongholdHexIsFreeAndCanBePicked()
        {
            IslandRecipe recipe = PlayerRecipe();
            recipe.BuildingChance = 1;
            ForgedIsland first = Generate(recipe)[0];
            Assert.IsNull(first.Hexes.Find(hex => hex.Id == first.StrongholdHexId).Building);

            string picked = first.Hexes.Find(hex => hex.Building.HasValue).Id;
            recipe.StrongholdPicks[first.Seed] = picked;
            List<ForgedIsland> after = Generate(recipe);

            Assert.AreEqual(picked, after[0].StrongholdHexId);
            Assert.IsNull(after[0].Hexes.Find(hex => hex.Id == picked).Building);

            // A pick on a hex the island no longer has is ignored.
            recipe.StrongholdPicks[first.Seed] = "99,99";
            Assert.AreEqual(first.StrongholdHexId, Generate(recipe)[0].StrongholdHexId);
        }

        [Test]
        public void AnEnemyFollowsTheRulesOfItsTier([Range(1, CleanupLevel.MaxTier)] int tier)
        {
            foreach (ForgedIsland island in Generate(EnemyRecipe(tier)))
            {
                Assert.AreEqual(tier, island.Tier);
                Assert.That(island.Hexes.Count, Is.InRange(5 + tier * 2, CleanupLevel.MaxEnemyHexes));
                Assert.That(island.Garrison.Count, Is.InRange(2 + tier, CleanupLevel.MaxGarrison));
                CollectionAssert.IsSubsetOf(island.Garrison.Distinct(), CleanupLevel.RaidPool(tier));
                Assert.AreNotEqual(IslandBehavior.Player, island.Behavior);
                Assert.IsNull(island.StrongholdHexId);
            }
        }

        [Test]
        public void AHandmadeEnemyIsMadeAsAsked()
        {
            IslandRecipe recipe = EnemyRecipe(1);
            recipe.Size = 9;
            recipe.Enemy.SizeByTier = false;
            recipe.Enemy.GarrisonByTier = false;
            recipe.Enemy.Garrison["ogre"] = 2;
            recipe.Enemy.Garrison["bat"] = 3;
            recipe.Enemy.Behavior = EnemyBehaviorMode.Approach;
            recipe.Enemy.Nests = 2;
            recipe.Enemy.Towers = 20;

            foreach (ForgedIsland island in Generate(recipe))
            {
                Assert.AreEqual(9, island.Hexes.Count);
                CollectionAssert.AreEquivalent(new[] { "ogre", "ogre", "bat", "bat", "bat" }, island.Garrison);
                Assert.AreEqual(IslandBehavior.Approach, island.Behavior);
                Assert.AreEqual(2, island.Structures.Count(structure => structure.Kind == EnemyStructureKind.Nest));
                // More towers than land: every hex takes one structure and no more.
                Assert.AreEqual(9, island.Structures.Count);
                CollectionAssert.AreEquivalent(island.Hexes.Select(hex => hex.Id), island.Structures.Select(structure => structure.HexId));
            }
        }

        [Test]
        public void ChangingTheGarrisonLeavesTheLandAlone()
        {
            IslandRecipe recipe = EnemyRecipe(3);
            string land = string.Join(" ", Generate(recipe)[0].Hexes.Select(hex => hex.Id + hex.Biome));
            recipe.Enemy.GarrisonByTier = false;
            recipe.Enemy.Garrison["wolf"] = 5;
            recipe.Enemy.Nests = 2;

            Assert.AreEqual(land, string.Join(" ", Generate(recipe)[0].Hexes.Select(hex => hex.Id + hex.Biome)));
        }

        [Test]
        public void NaturalnessSeparatesBiomesThatDoNotFitAndKeepsTheirAmounts()
        {
            IslandRecipe any = new IslandRecipe { Count = Samples, Size = 40, RequireBuildable = false };
            IslandRecipe natural = any.Clone();
            natural.Naturalness = 1;

            double Conflict(List<ForgedIsland> islands)
            {
                return islands.Sum(island => Climate.Conflict(island.Hexes.Select(hex => hex.Axial).ToList(), island.Hexes.Select(hex => hex.Biome).ToList()));
            }

            List<ForgedIsland> before = Generate(any);
            List<ForgedIsland> after = Generate(natural);

            Assert.Less(Conflict(after), Conflict(before) * 0.5);
            for (int index = 0; index < before.Count; index += 1)
            {
                CollectionAssert.AreEqual(before[index].BiomeCounts(), after[index].BiomeCounts());
            }
        }

        [Test]
        public void KindsSurviveTheFile()
        {
            IslandRecipe player = PlayerRecipe();
            player.Count = 2;
            player.Shape = IslandShape.Crescent;
            IslandRecipe enemy = EnemyRecipe(4);
            enemy.Count = 2;
            enemy.Enemy.Nests = 1;
            enemy.Enemy.Towers = 2;
            IslandRecipe handmade = EnemyRecipe(2);
            handmade.Count = 1;
            handmade.Enemy.GarrisonByTier = false;
            handmade.Enemy.Garrison["witch"] = 2;
            handmade.Enemy.Behavior = EnemyBehaviorMode.Drift;
            IslandSetSpec spec = new IslandSetSpec { Seed = "file", Recipes = { player, enemy, handmade } };
            ForgedIsland first = IslandForge.Generate(spec)[0];
            player.StrongholdPicks[first.Seed] = first.Hexes.Last().Id;
            List<ForgedIsland> islands = IslandForge.Generate(spec);

            IslandSetFile.FromJson(IslandSetFile.ToJson("test", spec, islands), out IslandSetSpec readSpec, out List<ForgedIsland> readIslands);

            CollectionAssert.AreEqual(islands.Select(Describe), readIslands.Select(Describe));
            CollectionAssert.AreEqual(islands.Select(Describe), IslandForge.Generate(readSpec).Select(Describe));
        }

        [Test]
        public void AVersionOneFileOpensAsPlainIslands()
        {
            const string json = "{\"version\":1,\"settings\":{\"seed\":\"x\",\"recipes\":[{\"name\":\"a\",\"count\":1,\"size\":5,\"mode\":\"share\"}]},\"islands\":[{\"name\":\"a 1\",\"hexes\":[{\"q\":0,\"r\":0,\"biome\":\"plains\"}]}]}";

            IslandSetFile.FromJson(json, out IslandSetSpec spec, out List<ForgedIsland> islands);

            Assert.AreEqual(IslandKind.Plain, spec.Recipes[0].Kind);
            Assert.AreEqual(IslandShape.Blob, spec.Recipes[0].Shape);
            Assert.AreEqual(IslandKind.Plain, islands[0].Kind);
        }

        [Test]
        public void AFileWithAnUnknownMonsterOrAStrayStrongholdIsRefused()
        {
            const string head = "{\"version\":2,\"settings\":{\"seed\":\"x\",\"recipes\":[]},\"islands\":[{\"name\":\"a\",\"hexes\":[{\"q\":0,\"r\":0,\"biome\":\"plains\"}],";

            Assert.Throws<InvalidDataException>(() => IslandSetFile.FromJson(head + "\"kind\":\"enemy\",\"garrison\":[\"dragon\"]}]}", out _, out _));
            Assert.Throws<InvalidDataException>(() => IslandSetFile.FromJson(head + "\"kind\":\"player\",\"stronghold\":\"5,5\"}]}", out _, out _));
        }
    }
}
