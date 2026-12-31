using System.Collections.Generic;
using System.IO;
using System.Linq;
using Hexwex.Core.Battle.Level;
using Hexwex.Core.Catalog;
using Hexwex.Core.Common;
using Hexwex.Core.Island;
using Hexwex.Core.Island.Forge;
using Hexwex.Core.Model;
using Hexwex.Dev.Islands;
using Hexwex.View.Island;
using NUnit.Framework;

namespace Hexwex.Dev.Tests
{
    /// <summary>The generator's player and enemy islands: strongholds, fair starts, garrisons, shapes and climate.</summary>
    public sealed class IslandKindTests
    {
        private const int Samples = 40;

        private static IslandType PlayerType()
        {
            return new IslandType { Kind = IslandKind.Player, FairStart = 3, Naturalness = 0.8, Land = { Name = "Игрок", Count = Samples, Size = 30 } };
        }

        private static IslandType EnemyType(int tier)
        {
            return new IslandType { Kind = IslandKind.Enemy, Enemy = { Tier = tier }, Land = { Name = "Враг", Count = Samples, RequireBuildable = false } };
        }

        private static List<KindIsland> Generate(params IslandType[] types)
        {
            IslandTypeSet set = new IslandTypeSet { Seed = "kinds" };
            set.Types.AddRange(types);

            return KindForge.Generate(set);
        }

        private static string Describe(KindIsland island)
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
                List<Axial> cells = KindForge.Outline(size, 0.6, shape, Rng.FromText("shape" + sample));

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
                    List<Axial> cells = KindForge.Outline(40, 0.6, shape, Rng.FromText("length" + sample));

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
                    HashSet<Axial> cells = new HashSet<Axial>(KindForge.Outline(40, 0.8, shape, Rng.FromText("shore" + sample)));

                    return cells.Sum(cell => HexMath.Neighbors(cell.Q, cell.R).Count(neighbor => !cells.Contains(neighbor)));
                });
            }

            Assert.Greater(Shore(figure), Shore(IslandShape.Blob) * 1.1);
        }

        [Test]
        public void APlayerStartsWithEnoughOfEachKindOfLandCloseBy([Values] IslandShape shape)
        {
            IslandType type = PlayerType();
            type.Shape = shape;

            foreach (KindIsland island in Generate(type))
            {
                Assert.IsTrue(island.Hexes.Exists(hex => hex.Id == island.StrongholdHexId), island.Name);
                Assert.IsTrue(FairStart.Count(island.Hexes, island.StrongholdHexId).All(count => count >= 3), island.Name);
            }
        }

        [Test]
        public void AFairStartKeepsExactAmountsWhenTheyHaveEnough()
        {
            IslandType type = PlayerType();
            type.Land.Mode = BiomeAmountMode.Count;
            type.Land.Biomes = new int[Biomes.All.Count];
            type.Land.Biomes[(int)BiomeId.Desert] = 18;
            type.Land.Biomes[(int)BiomeId.Mountains] = 4;
            type.Land.Biomes[(int)BiomeId.Forrest] = 4;
            type.Land.Biomes[(int)BiomeId.Plains] = 4;

            foreach (KindIsland island in Generate(type))
            {
                CollectionAssert.AreEqual(type.Land.Biomes, island.Land.BiomeCounts());
            }
        }

        [Test]
        public void TheStrongholdHexIsFreeAndCanBePicked()
        {
            IslandType type = PlayerType();
            type.Land.BuildingChance = 1;
            KindIsland first = Generate(type)[0];
            Assert.IsNull(first.Hexes.Find(hex => hex.Id == first.StrongholdHexId).Building);

            string picked = first.Hexes.Find(hex => hex.Building.HasValue).Id;
            type.StrongholdPicks[first.Seed] = picked;
            List<KindIsland> after = Generate(type);

            Assert.AreEqual(picked, after[0].StrongholdHexId);
            Assert.IsNull(after[0].Hexes.Find(hex => hex.Id == picked).Building);

            // A pick on a hex the island no longer has is ignored.
            type.StrongholdPicks[first.Seed] = "99,99";
            Assert.AreEqual(first.StrongholdHexId, Generate(type)[0].StrongholdHexId);
        }

        [Test]
        public void AnEnemyFollowsTheRulesOfItsTier([Values(1, 2, 3, 4, 5, 6)] int tier)
        {
            RaidRules.Limits limits = RaidRules.Of(tier);

            foreach (KindIsland island in Generate(EnemyType(tier)))
            {
                Assert.AreEqual(tier, island.Tier);
                Assert.That(island.Hexes.Count, Is.InRange(5, limits.MaxHexes));
                Assert.That(island.Garrison.Count, Is.InRange(1, limits.MaxGarrison));
                CollectionAssert.IsSubsetOf(island.Garrison.Distinct(), limits.Monsters);
                Assert.AreNotEqual(IslandBehavior.Player, island.Behavior);
                Assert.IsNull(island.StrongholdHexId);
            }
        }

        [Test]
        public void ATierIsTheGamesOwnRaid()
        {
            Assert.AreEqual(6, RaidRules.MaxTier);
            for (int tier = 1; tier < RaidRules.MaxTier; tier += 1)
            {
                Assert.Less(RaidRules.Of(tier).MaxHexes, RaidRules.Of(tier + 1).MaxHexes + 1);
                Assert.Less(RaidRules.Of(tier).MaxGarrison, RaidRules.Of(tier + 1).MaxGarrison + 1);
            }

            // The weakest raid brings no ogre, and the strongest does.
            CollectionAssert.DoesNotContain(RaidRules.Of(1).Monsters, "ogre");
            CollectionAssert.Contains(RaidRules.Of(6).Monsters, "ogre");
        }

        /// <summary>The game's own guarantee fills in exactly the groups the generator thinks are missing.</summary>
        [Test]
        public void TheStartGroupsAreTheGames()
        {
            foreach (Biome biome in Biomes.All)
            {
                HashSet<BiomeId> added = new HashSet<BiomeId>();
                for (int sample = 0; sample < 200; sample += 1)
                {
                    List<HexTile> hexes = HexMath.Area(3).Select(cell => new HexTile { Q = cell.Q, R = cell.R, Biome = biome.Id }).ToList();
                    IslandGen.EnforceRequiredGroups(hexes, Rng.FromText("groups" + sample));
                    added.UnionWith(hexes.Select(hex => hex.Biome).Where(other => other != biome.Id));
                }

                CollectionAssert.AreEquivalent(FairStart.StartGroups.Where(group => !group.Contains(biome.Id)).SelectMany(group => group), added);
            }
        }

        [Test]
        public void APlainTypeIsTheGamesOwnIsland()
        {
            IslandRecipe land = new IslandRecipe { Count = Samples, Size = 25, BuildingChance = 0.4, ToxicityMax = 30 };
            IslandSetSpec spec = new IslandSetSpec { Seed = "kinds", Recipes = { land } };
            string Land(List<HexTile> hexes) => string.Join(" ", hexes.Select(hex => hex.Id + hex.Biome + hex.Toxicity + hex.Building));

            CollectionAssert.AreEqual(IslandForge.Generate(spec).Select(island => Land(island.Hexes)), Generate(new IslandType { Land = land }).Select(island => Land(island.Hexes)));

            // An enemy without its size by tier grows through the generator's own code, which must not drift from the game's.
            IslandType enemy = new IslandType { Kind = IslandKind.Enemy, Land = land, Enemy = { SizeByTier = false } };
            CollectionAssert.AreEqual(IslandForge.Generate(spec).Select(island => Land(island.Hexes)), Generate(enemy).Select(island => Land(island.Hexes)));
        }

        [Test]
        public void AHandmadeEnemyIsMadeAsAsked()
        {
            IslandType type = EnemyType(1);
            type.Land.Size = 9;
            type.Enemy.SizeByTier = false;
            type.Enemy.GarrisonByTier = false;
            type.Enemy.Garrison["ogre"] = 2;
            type.Enemy.Garrison["bat"] = 3;
            type.Enemy.Behavior = EnemyBehaviorMode.Approach;
            type.Enemy.Nests = 2;
            type.Enemy.Towers = 20;

            foreach (KindIsland island in Generate(type))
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
            IslandType type = EnemyType(3);
            string land = string.Join(" ", Generate(type)[0].Hexes.Select(hex => hex.Id + hex.Biome));
            type.Enemy.GarrisonByTier = false;
            type.Enemy.Garrison["wolf"] = 5;
            type.Enemy.Nests = 2;

            Assert.AreEqual(land, string.Join(" ", Generate(type)[0].Hexes.Select(hex => hex.Id + hex.Biome)));
        }

        [Test]
        public void NaturalnessSeparatesBiomesThatDoNotFitAndKeepsTheirAmounts()
        {
            IslandType any = new IslandType { Land = { Count = Samples, Size = 40, RequireBuildable = false } };
            IslandType natural = any.Clone();
            natural.Naturalness = 1;

            double Conflict(List<KindIsland> islands)
            {
                return islands.Sum(island => Climate.Conflict(island.Hexes.Select(hex => hex.Axial).ToList(), island.Hexes.Select(hex => hex.Biome).ToList()));
            }

            List<KindIsland> before = Generate(any);
            List<KindIsland> after = Generate(natural);

            Assert.Less(Conflict(after), Conflict(before) * 0.5);
            for (int index = 0; index < before.Count; index += 1)
            {
                CollectionAssert.AreEqual(before[index].Land.BiomeCounts(), after[index].Land.BiomeCounts());
            }
        }

        [Test]
        public void KindsSurviveTheFile()
        {
            IslandType player = PlayerType();
            player.Land.Count = 2;
            player.Shape = IslandShape.Crescent;
            IslandType enemy = EnemyType(4);
            enemy.Land.Count = 2;
            enemy.Enemy.Nests = 1;
            enemy.Enemy.Towers = 2;
            IslandType handmade = EnemyType(2);
            handmade.Land.Count = 1;
            handmade.Enemy.GarrisonByTier = false;
            handmade.Enemy.Garrison["witch"] = 2;
            handmade.Enemy.Behavior = EnemyBehaviorMode.Drift;
            IslandTypeSet set = new IslandTypeSet { Seed = "file", Types = { player, enemy, handmade } };
            KindIsland first = KindForge.Generate(set)[0];
            player.StrongholdPicks[first.Seed] = first.Hexes.Last().Id;
            List<KindIsland> islands = KindForge.Generate(set);

            string json = KindSetFile.ToJson("test", set, islands);
            KindSetFile.FromJson(json, out IslandTypeSet readSet, out List<KindIsland> readIslands);

            CollectionAssert.AreEqual(islands.Select(Describe), readIslands.Select(Describe));
            CollectionAssert.AreEqual(islands.Select(Describe), KindForge.Generate(readSet).Select(Describe));

            // The game's own reader takes the land out of the very same file.
            IslandSetFile.FromJson(json, out _, out List<ForgedIsland> lands);
            CollectionAssert.AreEqual(islands.Select(island => island.Hexes.Count), lands.Select(land => land.Hexes.Count));
        }

        [Test]
        public void AFileOfTheGameOpensAsPlainIslands()
        {
            IslandSetSpec spec = new IslandSetSpec { Seed = "x", Recipes = { new IslandRecipe { Name = "a", Count = 2 } } };

            KindSetFile.FromJson(IslandSetFile.ToJson("a", spec, IslandForge.Generate(spec)), out IslandTypeSet set, out List<KindIsland> islands);

            Assert.AreEqual(IslandKind.Plain, set.Types.Single().Kind);
            Assert.AreEqual(2, islands.Count);
            Assert.IsTrue(islands.All(island => island.Kind == IslandKind.Plain));
        }

        [Test]
        public void ABrokenDevSectionIsRefused()
        {
            const string head = "{\"version\":1,\"settings\":{\"seed\":\"x\",\"recipes\":[]},\"islands\":[{\"name\":\"a\",\"hexes\":[{\"q\":0,\"r\":0,\"biome\":\"plains\"}]}],\"dev\":{\"islands\":[";

            Assert.DoesNotThrow(() => KindSetFile.FromJson(head + "{\"kind\":\"player\",\"stronghold\":\"0,0\"}]}}", out _, out _));
            Assert.Throws<InvalidDataException>(() => KindSetFile.FromJson(head + "{\"kind\":\"enemy\",\"garrison\":[\"dragon\"]}]}}", out _, out _));
            Assert.Throws<InvalidDataException>(() => KindSetFile.FromJson(head + "{\"kind\":\"player\",\"stronghold\":\"5,5\"}]}}", out _, out _));
            Assert.Throws<InvalidDataException>(() => KindSetFile.FromJson(head + "{\"kind\":\"player\"},{\"kind\":\"player\"}]}}", out _, out _));
        }
    }
}
