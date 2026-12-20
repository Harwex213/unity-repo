using System;
using System.Collections.Generic;
using System.Linq;
using Hexwex.Core.Battle.Level;
using Hexwex.Core.Common;

namespace Hexwex.Core.Battle.Sim
{
    /// <summary>
    ///     The auto-battle of the cleanup phase (<c>core/cleanup-sim.ts</c>). The
    ///     player steers their island; the units on every island find their own fights.
    ///     The sim is deterministic: one seed, a fixed tick and a fixed update order
    ///     give the same battle every time. Every moving thing keeps its position from
    ///     the previous tick, so the view can interpolate between two ticks.
    ///     All distances are in the prototype's canvas units: one hex is
    ///     <see cref="HexMath.HexSize" /> in radius, x is right and y is down.
    /// </summary>
    public sealed partial class CleanupSim
    {
        public const int TickHz = 30;
        public const double TickSeconds = 1.0 / TickHz;

        private const double PlayerAcceleration = 420;
        private const double PlayerMaxSpeed = 170;
        private const double PlayerDragIdle = 1.8;
        private const double PlayerDragSteering = 0.5;
        private const double DriftMaxSpeed = 16;
        private const double DriftWobble = 60;
        private const double ApproachSpeed = 34;
        private const double ApproachRadius = 1100;

        /// <summary>Islands answer a change of desired velocity at this rate per second.</summary>
        private const double EnemyResponse = 0.8;

        /// <summary>Enemy islands and husks keep this far from the fog: they never sail into it.</summary>
        private const double FogShy = 40;

        /// <summary>Melee reach against a flyer, and the reach of a flyer with the range of a melee unit.</summary>
        private const double FlyerReach = 70;

        /// <summary>A flyer counts as over a hex this close to its centre.</summary>
        private const double HoverRadius = 60;

        private const double PlayerFlyerAggro = 480;
        private const double PlayerFlyerLeash = 700;
        private const double EnemyFlyerAggro = 460;
        private const double EnemyFlyerLeash = 900;
        private const double FlyerSeparation = 30;
        private const double FlyerSteering = 6;

        /// <summary>Ground monsters chase no farther than this many hex steps from where they stand.</summary>
        private const int EnemyChaseSteps = 8;

        /// <summary>A foreign island this close pulls idle units to the rim facing it.</summary>
        private const double RallyGap = 420;

        private const int RallyNodes = 5;
        private const double IdleWaitMin = 1.2;
        private const double IdleWaitSpread = 2.4;
        private const double IdlePace = 0.55;
        private const double RegenDelay = 3;
        private const double RegenSharePerSecond = 0.03;
        private const double DamageRoll = 0.3;

        /// <summary>A cleared island waits this long for the player to dock it, then starts to drift off.</summary>
        private const double DriftDelay = 10;

        private const double DriftAwaySpeed = 16;

        /// <summary>Seconds after clearing when an undocked island is gone for good.</summary>
        private const double LostAfter = 24;

        private const double LossDelay = 1.5;
        private const double WinDelay = 1;

        /// <summary>The event queue is drained by the view; this cap guards a stalled one.</summary>
        private const int MaxEvents = 400;

        private static readonly double HexStep = CleanupCollision.HexStep;
        public readonly List<SimIsland> Islands = new();
        public readonly List<Unit> Lost = new();
        private readonly List<AnnexedHex> _annexed = new();
        private readonly List<Body> _bodies = new();

        /// <summary>Neighbours across a bridge, rebuilt every tick.</summary>
        private readonly List<List<int>> _bridgeLinks = new();

        private readonly List<Bridge> _bridges = new();
        private readonly List<string> _destroyedHexIds = new();
        private readonly List<PairDistance> _distances = new();

        /// <summary>Neighbours inside one island. They change only when an island joins or a hex is destroyed.</summary>
        private readonly List<List<int>> _innerLinks = new();

        private readonly Rng _rng;
        private readonly Dictionary<string, int> _startHp = new();

        /// <summary>0..1: how far the player's island has sailed through the fog. 1 is out of the battle.</summary>
        public double ExitProgress;

        /// <summary>The fog round the clearing the level is fought in.</summary>
        public CleanupFog Fog;

        /// <summary>True while the player's island is in the fog, out of the enemy's sight.</summary>
        public bool Hidden;

        public int Kills;

        /// <summary>The player's mana: the pool at the start minus what the skill spent.</summary>
        public int Mana;

        public int ManaSpent;
        public List<SimProjectile> Projectiles = new();

        /// <summary>Structures razed in this battle.</summary>
        public int Razed;

        /// <summary>Everything the player fielded, dead or alive.</summary>
        public List<Unit> Roster;

        public uint Seed;
        public SimStatus Status = SimStatus.Running;

        /// <summary>Hp of each structure on the player's island, by hex index. -1 where nothing stands.</summary>
        public double[] StructureHpByHex;

        /// <summary>Structures standing when the battle began. Zero means defeat by ruin cannot happen.</summary>
        public int StructuresAtStart;

        public int Tick;
        public int Tier;
        public List<SimUnit> Units = new();

        /// <summary>Tick at which the end condition was first met, or -1.</summary>
        private int _endingTick = -1;

        private List<SimEvent> _events = new();

        /// <summary>Hex steps to the nearest foe, per side, rebuilt every tick. -1 is unreachable.</summary>
        private int[] _flowToEnemy;

        private int[] _flowToPlayer;

        /// <summary>Smallest gap between each pair of islands, rebuilt every tick.</summary>
        private double[] _gaps;

        private double _inputX;
        private double _inputY;
        private int _nextUnitId = 1;

        /// <summary>Nodes of hexes destroyed in battle. They stay in the arrays but are never walked again.</summary>
        private bool[] _nodeGone;

        private int[] _nodeHex;

        /* The hex graph. Node n is hex NodeHex[n] of island NodeIsland[n]. */
        private int[] _nodeIsland;
        private double[] _nodeX;
        private double[] _nodeY;
        private int _skillReadyTick;

        private CleanupSim(uint seed)
        {
            Seed = seed;
            _rng = new Rng(seed);
        }

        public SimIsland PlayerIsland => Islands.Count > 0 ? Islands[0] : null;

        public int NodeCount => _nodeIsland.Length;

        public int ArmyAlive
        {
            get { return Units.Count(unit => unit.Alive && unit.Side == CleanupSide.Player && !unit.IsStructure); }
        }

        public int StructuresStanding
        {
            get { return Units.Count(unit => unit.Alive && unit.IsStructure); }
        }

        /// <summary>Seconds until the skill is ready. 0 is ready.</summary>
        public double SkillCooldown => Math.Max(0, (_skillReadyTick - Tick) * TickSeconds);

        /// <summary>The stronghold's hp in percent, rounded, or -1 when the island has none.</summary>
        public int StrongholdPct
        {
            get
            {
                var player = PlayerIsland;
                var index = player != null ? player.Hexes.FindIndex(hex => hex.Stronghold) : -1;
                if (index < 0 || player.Hexes[index].MaxHp <= 0) return -1;

                return JsMath.Round(Math.Max(0, StructureHpByHex[index]) / player.Hexes[index].MaxHp * 100);
            }
        }

        public static CleanupSim Create(LevelSpec level, uint seed)
        {
            var sim = new CleanupSim(seed) { Tier = level.Tier, Roster = level.Roster, Mana = level.Mana };
            var nodeCount = 0;

            for (var index = 0; index < level.Islands.Count; index += 1)
            {
                var spec = level.Islands[index];
                var mass = spec.Side == CleanupSide.Player ? Math.Max(12, spec.Hexes.Count) * 1.5 : spec.Hexes.Count;
                var body = CreateBody(spec.Hexes, spec.X, spec.Y, mass);
                body.Anchored = spec.Side == CleanupSide.Enemy;

                var island = new SimIsland
                {
                    Index = index,
                    Id = spec.Id,
                    Label = spec.Label,
                    Side = spec.Side,
                    Behavior = spec.Behavior,
                    Hexes = new List<CleanupHex>(spec.Hexes),
                    Body = body,
                    Nodes = Enumerable.Range(nodeCount, spec.Hexes.Count).ToList(),
                    HomeX = spec.X,
                    HomeY = spec.Y,
                    WobblePhase = sim._rng.Next() * Math.PI * 2,
                    GarrisonTotal = spec.Garrison.Count,
                    Px = spec.X,
                    Py = spec.Y
                };
                UpdateExtent(island);
                sim.Islands.Add(island);
                sim._bodies.Add(body);
                nodeCount += spec.Hexes.Count;
            }

            sim._nodeIsland = new int[nodeCount];
            sim._nodeHex = new int[nodeCount];
            sim._nodeX = new double[nodeCount];
            sim._nodeY = new double[nodeCount];
            sim._nodeGone = new bool[nodeCount];
            sim._flowToEnemy = new int[nodeCount];
            sim._flowToPlayer = new int[nodeCount];
            sim._gaps = new double[sim.Islands.Count * sim.Islands.Count];
            for (var node = 0; node < nodeCount; node += 1)
            {
                sim._innerLinks.Add(new List<int>());
                sim._bridgeLinks.Add(new List<int>());
            }

            foreach (var island in sim.Islands)
            {
                for (var index = 0; index < island.Hexes.Count; index += 1)
                {
                    sim._nodeIsland[island.Nodes[index]] = island.Index;
                    sim._nodeHex[island.Nodes[index]] = index;
                }

                sim.RebuildInnerLinks(island);
            }

            var player = sim.PlayerIsland;
            sim.Fog = new CleanupFog(
                sim.Islands.Select(island => new[] { island.CenterX, island.CenterY, island.Body.Radius }).ToList(),
                seed);
            sim.StructureHpByHex = new double[player != null ? player.Hexes.Count : 0];

            if (player != null)
            {
                for (var index = 0; index < player.Hexes.Count; index += 1)
                {
                    sim._startHp[player.Hexes[index].Id] = player.Hexes[index].Hp;
                    sim.StructureHpByHex[index] = -1;
                    sim.AddStructure(player.Hexes[index], index);
                }

                var strongholdHex = player.Hexes.FindIndex(hex => hex.Stronghold);
                var nodes = sim.SpawnNodes(player, strongholdHex);
                for (var index = 0; index < level.Roster.Count; index += 1)
                    sim.AddUnit(level.Roster[index], CleanupSide.Player, 0, nodes[index % nodes.Count], 1);
            }

            foreach (var island in sim.Islands)
            {
                if (island.Side != CleanupSide.Enemy) continue;

                var nodes = sim.SpawnNodes(island, -1);
                var garrison = level.Islands[island.Index].Garrison;
                for (var index = 0; index < garrison.Count; index += 1)
                    sim.AddUnit(garrison[index], CleanupSide.Enemy, island.Index, nodes[index % nodes.Count],
                        level.Growth);
            }

            sim.RefreshWorld();

            return sim;
        }

        /* ---------- what the view and the session read ---------- */

        /// <summary>The island a ground unit stands on, or <c>null</c> for a flyer.</summary>
        public SimIsland IslandOf(SimUnit unit)
        {
            return unit.Node >= 0 ? Islands[_nodeIsland[unit.Node]] : null;
        }

        public double NodeX(int node)
        {
            return _nodeX[node];
        }

        public double NodeY(int node)
        {
            return _nodeY[node];
        }

        /// <summary>The steering of the player's island, each axis in -1..1. Y points down the prototype's plane.</summary>
        public void SetInput(double x, double y)
        {
            _inputX = Math.Max(-1, Math.Min(1, x));
            _inputY = Math.Max(-1, Math.Min(1, y));
        }

        /// <summary>Takes the events queued since the last call.</summary>
        public List<SimEvent> DrainEvents()
        {
            var events = _events;
            _events = new List<SimEvent>();

            return events;
        }

        public int GarrisonAlive(int island)
        {
            var alive = 0;
            foreach (var unit in Units)
                if (unit.Alive && unit.Side == CleanupSide.Enemy && unit.HomeIsland == island)
                    alive += 1;

            return alive;
        }

        /// <summary>Whole seconds until an undocked husk is lost, or -1.</summary>
        public int DriftLeft(SimIsland island)
        {
            return island.State == IslandState.Cleared
                ? (int)Math.Max(0, Math.Ceiling(LostAfter - (Tick - island.StateTick) * TickSeconds))
                : -1;
        }

        /// <summary>What the level ends with.</summary>
        public CleanupResult Result()
        {
            var enemies = Islands.FindAll(island => island.Side == CleanupSide.Enemy);
            var player = PlayerIsland;
            var hexes = player != null ? player.Hexes : new List<CleanupHex>();
            var hexById = hexes.ToDictionary(hex => hex.Id, hex => hex);

            var structures = new List<StructureResult>();
            for (var index = 0; index < hexes.Count; index += 1)
            {
                var hex = hexes[index];
                if (hex.MaxHp > 0)
                    structures.Add(new StructureResult
                    {
                        HexId = hex.Id,
                        Hp = JsMath.Round(Math.Max(0, StructureHpByHex[index])),
                        StartHp = _startHp.TryGetValue(hex.Id, out var startHp) ? startHp : hex.Hp,
                        MaxHp = hex.MaxHp
                    });
            }

            // A joined hex keeps the toxicity it has now; a joined hex destroyed later is gone.
            var annexed = new List<AnnexedHex>();
            foreach (var gain in _annexed)
                if (hexById.TryGetValue(HexMath.HexId(gain.Q, gain.R), out var now))
                    annexed.Add(new AnnexedHex { Q = gain.Q, R = gain.R, Biome = gain.Biome, Toxicity = now.Toxicity });

            var outcome = Status == SimStatus.Won ? CleanupOutcome.Won :
                Status == SimStatus.Lost ? CleanupOutcome.Lost : CleanupOutcome.Retreated;
            if (enemies.Count == 0) outcome = CleanupOutcome.Calm;

            return new CleanupResult
            {
                Outcome = outcome,
                TotalIslands = enemies.Count,
                ClearedIslands = enemies.Count(island => island.State != IslandState.Active),
                AttachedIslands = enemies.Count(island => island.State == IslandState.Attached),
                // A lost battle claims nothing: the island is in ruins.
                Annexed = Status == SimStatus.Lost ? new List<AnnexedHex>() : annexed,
                Survivors = Units.Where(unit => unit.Alive && unit.Side == CleanupSide.Player && !unit.IsStructure)
                    .Select(unit => (Unit)unit.Stats).ToList(),
                Lost = new List<Unit>(Lost),
                Kills = Kills,
                Structures = structures,
                Razed = Razed,
                DestroyedHexIds = new List<string>(_destroyedHexIds),
                ManaSpent = ManaSpent
            };
        }

        /// <summary>
        ///     Ends a level that is still running as a retreat, at the same cost as
        ///     sailing out through the fog. Only the turn flow calls it, as a safety
        ///     net when the phase moves on without the level having ended.
        /// </summary>
        public void Retreat()
        {
            if (Status == SimStatus.Running) LeaveBattle();
        }

        /// <summary>One fixed tick of the whole level. Does nothing once the level has ended.</summary>
        public void Step()
        {
            if (Status != SimStatus.Running) return;

            var dt = TickSeconds;
            Tick += 1;

            SteerIslands(dt);
            RefreshWorld();

            foreach (var unit in Units)
            {
                unit.Px = unit.X;
                unit.Py = unit.Y;
                unit.Cooldown -= dt;
                unit.InFog = Fog.Covers(unit.X, unit.Y);
                if (unit.Node < 0) unit.HoverNode = HoverNodeAt(unit.X, unit.Y);
            }

            BuildFlow(CleanupSide.Enemy, _flowToEnemy);
            BuildFlow(CleanupSide.Player, _flowToPlayer);

            foreach (var unit in Units)
            {
                if (!unit.Alive) continue;

                if (unit.IsStructure)
                {
                    StepStructure(unit);

                    continue;
                }

                if (unit.Node < 0)
                    StepFlyer(unit, dt);
                else
                    StepGroundUnit(unit, dt);

                if (unit.Side == CleanupSide.Player && unit.Hp < unit.MaxHp &&
                    (Tick - unit.LastHurtTick) * dt > RegenDelay)
                    unit.Hp = Math.Min(unit.MaxHp, unit.Hp + unit.MaxHp * RegenSharePerSecond * dt);
            }

            StepProjectiles(dt);

            // Ground units ride their island: the world position follows the local one.
            foreach (var unit in Units)
            {
                if (unit.Node < 0) continue;

                var island = Islands[_nodeIsland[unit.Node]];
                unit.X = island.Body.X + unit.Lx;
                unit.Y = island.Body.Y + unit.Ly;
            }

            Units.RemoveAll(unit => !unit.Alive);
            StepIslandStates();
            StepStatus();
            StepExit();
        }
    }
}