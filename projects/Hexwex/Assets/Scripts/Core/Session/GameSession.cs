using System;
using System.Collections.Generic;
using Hexwex.Core.Battle.Sim;
using Hexwex.Core.Catalog;
using Hexwex.Core.Common;
using Hexwex.Core.Economy;
using Hexwex.Core.Economy.Slot;
using Hexwex.Core.Globe;
using Hexwex.Core.Island;
using Hexwex.Core.Model;

namespace Hexwex.Core.Session
{
    /// <summary>
    ///     One game of Toxic Island. It stands where the prototype's <c>store/</c> and
    ///     <c>domain/</c> stood: it owns the only mutable state, and every action goes
    ///     through it. The view reads the state, calls the actions and listens to
    ///     <see cref="Changed" /> and <see cref="Notice" />; it never writes.
    ///     The prototype paces the rivals with timers and plays animations between
    ///     steps. Neither changes a result, because every roll is seeded by the world
    ///     seed, the turn and the player. Here the rivals play their phase the moment
    ///     the player ends it.
    ///     A turn is build, tax, scout, clear. The clear phase is a real-time battle:
    ///     the view asks for its ticks through <see cref="StepBattle" />. A turn whose
    ///     cell holds no wild islands skips it.
    /// </summary>
    public sealed partial class GameSession
    {
        public const string DefaultNickname = "Mom010";

        private const string PopulationPhaseNotice = "Жителей можно перераспределять только в фазе строительства";

        private int _soilCleansedTurn;

        public GameSession(string nickname)
        {
            var trimmed = (nickname ?? "").Trim();

            Nickname = trimmed.Length > 0 ? trimmed : DefaultNickname;
            Players = IslandGen.CreatePlayers(Nickname);
            World = WorldGen.Create(Nickname, Players.ConvertAll(player => player.Id), out var placement);
            foreach (var player in Players)
                player.CellId = placement.GetValueOrDefault(player.Id, "");

            Researched = new List<TechId>();
            Turn = 1;
            Phase = Phase.Build;
            Stage = GameStage.Setup;

            // The prototype lets the rivals place their strongholds a second apart.
            // The hex is seeded per rival, so the moment does not change it.
            foreach (var player in Players)
            {
                if (player.IsHuman) continue;

                var hexId = Stronghold.PickHex(player, Rng.FromText(Nickname + ":stronghold:" + player.Id));
                if (hexId != null) Stronghold.Place(player, hexId);
            }
        }

        /// <summary>The nickname is the world seed: the same name always grows the same islands.</summary>
        public string Nickname { get; }

        public List<Player> Players { get; }
        public GameStage Stage { get; private set; }
        public int Turn { get; private set; }
        public Phase Phase { get; private set; }
        public List<TechId> Researched { get; }

        /// <summary><c>null</c> while the game goes on.</summary>
        public GameOutcome Outcome { get; private set; }

        /// <summary>Every player's rolled dice. Set only while the tax phase is open.</summary>
        public List<TaxPlan> TaxPlans { get; private set; }

        /// <summary>What the player's last tax phase paid, for the view to animate.</summary>
        public List<TaxPayout> LastPayouts { get; private set; }

        /// <summary>The player's spin at the end of the last tax phase, or <c>null</c> when the slot stayed off.</summary>
        public SlotSpin LastSlotSpin { get; private set; }

        /// <summary>The global map: the sphere of cells the islands fly over.</summary>
        public World World { get; }

        /// <summary>Staying in a cell dumps toxicity into it, so a flight has to be remembered.</summary>
        public bool MovedThisTurn { get; private set; }

        /// <summary>The event the trail threw when the last scout phase closed, or <c>null</c>.</summary>
        public TrailEvent LastTrailEvent { get; private set; }

        /// <summary>The running level of the clear phase, or <c>null</c> outside it.</summary>
        public CleanupSim Battle { get; private set; }

        /// <summary>Set when the level ends, while the clear phase is still open. The results screen shows it.</summary>
        public CleanupResult BattleResult { get; private set; }

        /// <summary>What the last battle handed back to the island.</summary>
        public CleanupResult LastBattleResult { get; private set; }

        public Player Human
        {
            get { return Players.Find(player => player.Id == IslandGen.HumanPlayerId); }
        }

        public TechEffects Effects => Techs.Effects(Researched);

        public TaxPlan HumanTaxPlan
        {
            get { return TaxPlans?.Find(plan => plan.PlayerId == IslandGen.HumanPlayerId); }
        }

        public bool IsBuildingAllowed => Stage == GameStage.Play && Phase == Phase.Build && Outcome == null;

        public bool IsTaxOpen => Stage == GameStage.Play && Phase == Phase.Tax && Outcome == null && TaxPlans != null;

        /// <summary>Raised after any change of the state.</summary>
        public event Action Changed;

        /// <summary>A short message for the player: why an action was refused, or what a rival did.</summary>
        public event Action<string> Notice;

        /// <summary>
        ///     A click on a hex during setup. The first click places the stronghold, and
        ///     a later click moves it. The choice is final once the game has started.
        /// </summary>
        public bool PlaceStronghold(string hexId)
        {
            if (Stage != GameStage.Setup) return false;

            if (!Stronghold.CanPlace(Human, hexId))
                return Refuse("Твердыню можно поставить только на свободный гекс своего острова");

            Stronghold.Place(Human, hexId);
            RaiseChanged();

            return true;
        }

        /// <summary>"Начать". It is refused until the player's stronghold stands.</summary>
        public bool StartGame()
        {
            if (Stage != GameStage.Setup) return false;

            if (Human.StrongholdHexId == null) return Refuse("Сначала поставьте твердыню");

            Stage = GameStage.Play;
            RaiseChanged();

            return true;
        }

        /// <summary>
        ///     The end-turn button. Ending the build phase opens the tax phase with
        ///     every die rolled. Ending the tax phase pays every player, spins the
        ///     slots and starts the next turn.
        /// </summary>
        public void EndPhase()
        {
            if (Stage != GameStage.Play || Outcome != null) return;

            if (Phase == Phase.Build)
            {
                foreach (var rival in ActiveRivals()) PlayRivalBuild(rival);

                // A converter built this turn wins at once.
                if (!ConcludeIfGameOver())
                {
                    Phase = Phase.Tax;
                    StartTaxPhase();
                }

                RaiseChanged();

                return;
            }

            if (Phase == Phase.Tax)
            {
                CollectTaxes();
                // The scout phase opens: nothing is spent yet, and no flight has been made.
                Phase = Phase.Scout;
                MovedThisTurn = false;
                LastTrailEvent = null;
                RaiseChanged();

                return;
            }

            HashSet<string> ruinedNow = null;

            if (Phase == Phase.Scout)
            {
                foreach (var rival in ActiveRivals()) PlayRivalScout(rival);

                // An island that did not fly leaves its toxicity in the cell it sat in.
                SettleExploration();
                Phase = Phase.Clear;

                foreach (var rival in ActiveRivals()) PlayRivalClear(rival);

                // A cell with no wild islands has nothing to clear: the turn ends at once.
                if (WorldRules.PendingIslands(World.Get(Human.CellId), Human) > 0)
                {
                    EnterClearing();
                    RaiseChanged();

                    return;
                }
            }
            else if (Phase == Phase.Clear)
            {
                // The level has to end before the turn can: the way out is through the fog.
                if (Battle is { Status: SimStatus.Running })
                {
                    Refuse("Бой ещё идёт: зачистите острова или уведите остров в туман");

                    return;
                }

                ruinedNow = FinishClearing();
            }

            FinishTurn(ruinedNow);
            RaiseChanged();
        }

        /// <summary>The end of a turn: the free repair, the second end-of-game check, the next build phase.</summary>
        private void FinishTurn(ICollection<string> ruinedNow)
        {
            StructureHp.RepairIsland(Human, ruinedNow);

            if (ConcludeIfGameOver()) return;

            Turn += 1;
            Phase = Phase.Build;
        }

        /// <summary>
        ///     The end-of-game check. It runs twice a turn: when the build phase ends
        ///     and when the turn ends. Returns <c>true</c> when the game is over.
        /// </summary>
        private bool ConcludeIfGameOver()
        {
            Outcome = GameOver.Check(Players, IslandGen.HumanPlayerId, Turn);

            return Outcome != null;
        }

        private bool Refuse(string message)
        {
            Notice?.Invoke(message);

            return false;
        }

        /// <summary>
        ///     Every change of the state ends here, so the population rule holds after
        ///     any of them: the army and the workers never outnumber the population,
        ///     and a hex that lost its building lost its workers too.
        /// </summary>
        private void RaiseChanged()
        {
            foreach (var player in Players) Population.Settle(player);

            Changed?.Invoke();
        }
    }
}