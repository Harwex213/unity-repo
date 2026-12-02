using System;
using System.Collections.Generic;
using System.Linq;
using Hexwex.Core.Catalog;
using Hexwex.Core.Common;
using Hexwex.Core.Model;

namespace Hexwex.Core.Globe
{
    /// <summary>
    ///     The global map (<c>core/world-gen.ts</c>). It is a Goldberg polyhedron:
    ///     the dual of an icosahedron whose faces are split into
    ///     <see cref="GridFrequency" />² triangles. That gives 10·f² + 2 cells: 12
    ///     pentagons and the rest hexagons. Cells carry unit-length coordinates; the
    ///     globe view scales them.
    ///     The order of the random draws is the prototype's. Do not reorder them: the
    ///     nickname is the seed of the planet.
    /// </summary>
    public static class WorldGen
    {
        /// <summary>Frequency 7 yields 492 cells.</summary>
        public const int GridFrequency = 7;

        /// <summary>How many art variants of each cell kind the prototype's globe draws.</summary>
        public const int CellVariants = 4;

        /// <summary>Two triangle corners closer than this are the same vertex.</summary>
        private const double WeldEpsilon = 1e-6;

        /// <summary>Rivals start at least this many flights away from each other.</summary>
        private const int MinPlayerDistance = 6;

        /// <summary>
        ///     The share of cells that hold land: islands and settlements. The rest is
        ///     void, a sea of clouds. Land is clustered by noise into archipelagos.
        /// </summary>
        private const double LandShare = 0.34;

        /// <summary>The share of land cells that hold a neutral settlement instead of wild islands.</summary>
        private const double SettlementShare = 0.12;

        private static readonly int[][] IcosahedronFaces =
        {
            new[] { 0, 11, 5 }, new[] { 0, 5, 1 }, new[] { 0, 1, 7 }, new[] { 0, 7, 10 }, new[] { 0, 10, 11 },
            new[] { 1, 5, 9 }, new[] { 5, 11, 4 }, new[] { 11, 10, 2 }, new[] { 10, 7, 6 }, new[] { 7, 1, 8 },
            new[] { 3, 9, 4 }, new[] { 3, 4, 2 }, new[] { 3, 2, 6 }, new[] { 3, 6, 8 }, new[] { 3, 8, 9 },
            new[] { 4, 9, 5 }, new[] { 2, 4, 11 }, new[] { 6, 2, 10 }, new[] { 8, 6, 7 }, new[] { 9, 8, 1 }
        };

        private static readonly BiomeId[] ColdBiomes =
            { BiomeId.Taiga, BiomeId.Tundra, BiomeId.Mountains, BiomeId.Cliffs };

        private static readonly BiomeId[] MildWetBiomes =
            { BiomeId.Forrest, BiomeId.Grassland, BiomeId.Hills, BiomeId.Swamp };

        private static readonly BiomeId[] MildDryBiomes =
            { BiomeId.Plains, BiomeId.Grassland, BiomeId.Hills, BiomeId.Crater };

        private static readonly BiomeId[] HotWetBiomes =
            { BiomeId.Rainforest, BiomeId.Swamp, BiomeId.Savanna, BiomeId.Volcano };

        private static readonly BiomeId[] HotDryBiomes =
            { BiomeId.Desert, BiomeId.Savanna, BiomeId.Badlands, BiomeId.Volcano };

        /// <summary>
        ///     Builds the planet and puts every player on a cell. The first id is the
        ///     human: the ring around their cell starts revealed.
        /// </summary>
        public static World Create(string seed, IReadOnlyList<string> playerIds,
            out Dictionary<string, string> placement)
        {
            var rng = Rng.FromText(seed + ":world");
            var cells = BuildCells(rng);
            placement = PlacePlayers(cells, playerIds, rng);
            PlaceSettlements(cells, new HashSet<string>(placement.Values), rng);

            var ownerByCell = new Dictionary<string, string>();
            foreach (var entry in placement) ownerByCell[entry.Value] = entry.Key;

            var humanCellId = playerIds.Count > 0 && placement.TryGetValue(playerIds[0], out var placed)
                ? placed
                : cells[0].Id;
            var humanCell = cells[int.Parse(humanCellId.Substring(1))];
            var homeRing = new HashSet<int>(humanCell.Neighbors) { humanCell.Index };
            var bossCell = PickBossCell(cells, placement.Values.ToList());
            // Factions roll from their own stream, so adding them left the planet itself unchanged.
            var factionRng = Rng.FromText(seed + ":factions");

            foreach (var cell in cells)
            {
                // A player knows the cell they sit in and the ring around it. The
                // rest of the sphere waits for scouting.
                cell.Revealed = homeRing.Contains(cell.Index);

                // Every player starts on an island cell that is already theirs: it
                // is home, with no wild islands left to fight.
                if (ownerByCell.TryGetValue(cell.Id, out var ownerId))
                {
                    cell.Kind = CellKind.Island;
                    cell.OwnerId = ownerId;
                    cell.IslandCount = 0;
                    cell.Activated = true;
                    cell.Cleared = true;

                    continue;
                }

                // The lair holds one island: the boss's own. It is Nexus Arcology,
                // the one city of Helios.
                if (cell == bossCell)
                {
                    cell.Boss = true;
                    cell.IslandCount = 1;
                    cell.Biome = BiomeId.Volcano;
                    cell.Faction = FactionId.Helios;

                    continue;
                }

                // Every other cell is rolled, held or not, so one cell's kind does
                // not shift the rolls of the cells after it.
                var roll = factionRng.Next();
                if (cell.Kind == CellKind.Island && cell.IslandCount > 0)
                    cell.Faction = Factions.Pick(cell.Biome, cell.IslandCount, roll);
            }

            return new World { Seed = seed, Cells = cells };
        }

        /// <summary>Flight counts from one cell to every other one. An unreachable cell reads -1.</summary>
        public static int[] DistancesFrom(IReadOnlyList<WorldCell> cells, int startIndex)
        {
            var distances = new int[cells.Count];
            for (var index = 0; index < distances.Length; index += 1) distances[index] = -1;

            var queue = new List<int> { startIndex };
            distances[startIndex] = 0;

            for (var head = 0; head < queue.Count; head += 1)
            {
                var current = queue[head];
                foreach (var next in cells[current].Neighbors)
                    if (distances[next] == -1)
                    {
                        distances[next] = distances[current] + 1;
                        queue.Add(next);
                    }
            }

            return distances;
        }

        /// <summary>The twelve icosahedron corners, already on the unit sphere.</summary>
        private static Vec3[] IcosahedronVertices()
        {
            var t = (1 + Math.Sqrt(5)) / 2;

            Vec3[] corners =
            {
                new(-1, t, 0), new(1, t, 0), new(-1, -t, 0), new(1, -t, 0),
                new(0, -1, t), new(0, 1, t), new(0, -1, -t), new(0, 1, -t),
                new(t, 0, -1), new(t, 0, 1), new(-t, 0, -1), new(-t, 0, 1)
            };

            return corners.Select(corner => corner.Normalized()).ToArray();
        }

        /// <summary>
        ///     Splits every icosahedron face into f² triangles on the sphere. Points on a
        ///     shared edge are computed once per face, so they are welded by distance.
        /// </summary>
        private static void GeodesicSphere(out List<Vec3> vertices, out List<int[]> triangles)
        {
            var corners = IcosahedronVertices();
            var welded = new List<Vec3>();
            triangles = new List<int[]>();
            const int steps = GridFrequency;

            int Weld(Vec3 point)
            {
                for (var index = 0; index < welded.Count; index += 1)
                {
                    var other = welded[index];
                    if (Math.Abs(other.X - point.X) < WeldEpsilon
                        && Math.Abs(other.Y - point.Y) < WeldEpsilon
                        && Math.Abs(other.Z - point.Z) < WeldEpsilon)
                        return index;
                }

                welded.Add(point);

                return welded.Count - 1;
            }

            foreach (var face in IcosahedronFaces)
            {
                var a = corners[face[0]];
                var b = corners[face[1]];
                var c = corners[face[2]];

                var grid = new List<int[]>();
                for (var row = 0; row <= steps; row += 1)
                {
                    var line = new int[steps - row + 1];
                    for (var column = 0; column <= steps - row; column += 1)
                    {
                        var weightA = (double)(steps - row - column) / steps;
                        var weightB = (double)column / steps;
                        var weightC = (double)row / steps;
                        line[column] = Weld((a * weightA + b * weightB + c * weightC).Normalized());
                    }

                    grid.Add(line);
                }

                for (var row = 0; row < steps; row += 1)
                {
                    var line = grid[row];
                    var nextLine = grid[row + 1];

                    for (var column = 0; column < line.Length - 1; column += 1)
                    {
                        triangles.Add(new[] { line[column], line[column + 1], nextLine[column] });

                        if (column + 1 < nextLine.Length)
                            triangles.Add(new[] { line[column + 1], nextLine[column + 1], nextLine[column] });
                    }
                }
            }

            vertices = welded;
        }

        /// <summary>Sorts a cell's corners around its centre, so the polygon does not self-cross.</summary>
        private static Vec3[] SortAroundCenter(Vec3 center, List<Vec3> corners)
        {
            var first = corners.Count > 0 ? corners[0] : new Vec3(1, 0, 0);
            var reference = (first - center * Vec3.Dot(first, center)).Normalized();
            var side = Vec3.Cross(center, reference);

            // OrderBy is stable, as the prototype's sort is.
            return corners.OrderBy(corner => Math.Atan2(Vec3.Dot(corner, side), Vec3.Dot(corner, reference))).ToArray();
        }

        /// <summary>A biome for wild islands: cold near the poles, hot near the equator.</summary>
        private static BiomeId IslandBiome(double latitude, double wetness, Rng rng)
        {
            if (latitude > 0.86) return wetness > 0.5 ? BiomeId.Tundra : BiomeId.PolarDesert;

            if (latitude > 0.62) return rng.Pick(ColdBiomes);

            if (latitude > 0.3) return wetness > 0.5 ? rng.Pick(MildWetBiomes) : rng.Pick(MildDryBiomes);

            return wetness > 0.5 ? rng.Pick(HotWetBiomes) : rng.Pick(HotDryBiomes);
        }

        /// <summary>One to three wild islands, mostly one or two. Both draws are always made.</summary>
        private static int RollIslandCount(Rng rng)
        {
            var second = rng.Next() < 0.45 ? 1 : 0;
            var third = rng.Next() < 0.15 ? 1 : 0;

            return 1 + second + third;
        }

        /// <summary>The dual: one cell per vertex of the geodesic sphere.</summary>
        private static WorldCell[] BuildCells(Rng rng)
        {
            GeodesicSphere(out var vertices, out var triangles);
            var landNoise = new PerlinNoise(rng);
            var wetNoise = new PerlinNoise(rng);
            var corners = vertices.Select(_ => new List<Vec3>()).ToArray();
            var neighbors = vertices.Select(_ => new SortedSet<int>()).ToArray();

            foreach (var triangle in triangles)
            {
                var centroid = (vertices[triangle[0]] + vertices[triangle[1]] + vertices[triangle[2]]).Normalized();

                foreach (var vertex in triangle)
                {
                    corners[vertex].Add(centroid);

                    foreach (var other in triangle)
                        if (other != vertex)
                            neighbors[vertex].Add(other);
                }
            }

            // Land is the top LandShare of a low-frequency noise, so it clusters.
            var landValue = new double[vertices.Count];
            for (var index = 0; index < vertices.Count; index += 1)
            {
                var v = vertices[index];
                var noise = landNoise.Fbm(v.X * 1.9, v.Y * 1.9, v.Z * 1.9, 4);
                landValue[index] = noise + (rng.Next() - 0.5) * 0.25;
            }

            var sorted = landValue.OrderByDescending(value => value).ToArray();
            var thresholdIndex = (int)Math.Floor(LandShare * sorted.Length);
            var threshold = thresholdIndex < sorted.Length ? sorted[thresholdIndex] : 0;

            var cells = new WorldCell[vertices.Count];
            for (var index = 0; index < vertices.Count; index += 1)
            {
                var center = vertices[index];
                var isLand = landValue[index] > threshold;
                var wetness = 0.5 + wetNoise.Fbm(center.X * 2.3, center.Y * 2.3, center.Z * 2.3, 3) * 0.5;
                // The draws keep the prototype's order: biome, variant, island count.
                var biome = IslandBiome(Math.Abs(center.Y), wetness, rng);
                var variant = (int)Math.Floor(rng.Next() * CellVariants * 6);
                var islandCount = isLand ? RollIslandCount(rng) : 0;

                cells[index] = new WorldCell
                {
                    Id = "c" + index,
                    Index = index,
                    Center = center,
                    Polygon = SortAroundCenter(center, corners[index]),
                    Neighbors = neighbors[index].ToArray(),
                    Kind = isLand ? CellKind.Island : CellKind.Void,
                    Variant = variant,
                    Biome = biome,
                    IslandCount = islandCount
                };
            }

            return cells;
        }

        /// <summary>Turns a share of the land into settlements, never two side by side.</summary>
        private static void PlaceSettlements(WorldCell[] cells, HashSet<string> reserved, Rng rng)
        {
            var pool = cells.Where(cell => cell.Kind == CellKind.Island && !reserved.Contains(cell.Id)).ToList();
            var target = JsMath.Round(pool.Count * SettlementShare);
            var chosen = new HashSet<int>();

            while (chosen.Count < target && pool.Count > 0)
            {
                var at = rng.NextIndex(pool.Count);
                var cell = pool[at];
                pool.RemoveAt(at);

                if (!cell.Neighbors.Any(chosen.Contains)) chosen.Add(cell.Index);
            }

            foreach (var index in chosen)
            {
                cells[index].Kind = CellKind.Settlement;
                cells[index].IslandCount = 0;
            }
        }

        /// <summary>Puts the players on cells far enough apart to be worth flying between.</summary>
        private static Dictionary<string, string> PlacePlayers(WorldCell[] cells, IReadOnlyList<string> playerIds,
            Rng rng)
        {
            var placed = new Dictionary<string, string>();
            var taken = new List<int[]>();

            foreach (var playerId in playerIds)
            {
                WorldCell cell = null;

                // The spacing relaxes if a crowded sphere cannot honour it.
                for (var spacing = MinPlayerDistance; spacing >= 1 && cell == null; spacing -= 1)
                {
                    var required = spacing;
                    var free = cells
                        .Where(candidate =>
                            candidate.Kind == CellKind.Island &&
                            taken.All(distances => distances[candidate.Index] >= required))
                        .ToList();

                    if (free.Count > 0) cell = rng.Pick(free);
                }

                var chosen = cell ?? rng.Pick(cells);
                taken.Add(DistancesFrom(cells, chosen.Index));
                placed[playerId] = chosen.Id;
            }

            return placed;
        }

        /// <summary>
        ///     The boss's lair: the island cell farthest from the nearest starting island.
        ///     A tie is broken by the cell index, so the same seed always picks the same
        ///     cell. Returns <c>null</c> only for a world with no free island cell.
        /// </summary>
        private static WorldCell PickBossCell(WorldCell[] cells, List<string> startCellIds)
        {
            var distances = cells
                .Where(cell => startCellIds.Contains(cell.Id))
                .Select(cell => DistancesFrom(cells, cell.Index))
                .ToList();
            WorldCell best = null;
            var bestDistance = -1;

            foreach (var cell in cells)
            {
                if (cell.Kind != CellKind.Island || startCellIds.Contains(cell.Id)) continue;

                var nearest = int.MaxValue;
                foreach (var list in distances) nearest = Math.Min(nearest, list[cell.Index]);

                if (nearest > bestDistance)
                {
                    best = cell;
                    bestDistance = nearest;
                }
            }

            return best;
        }
    }
}