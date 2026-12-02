using Hexwex.Core.Catalog;
using Hexwex.Core.Island;
using Hexwex.Core.Model;

namespace Hexwex.Core.Session
{
    public partial class GameSession
    {
        public bool Build(string hexId, BuildingId buildingId)
        {
            var player = Human;
            var hex = player.FindHex(hexId);
            if (!IsBuildingAllowed || hex == null) return false;

            var building = Buildings.Get(buildingId);
            var discount = Effects.StoneDiscount;
            var refusal = BuildRules.BuildRefusal(player, hex, building, discount);
            if (refusal != null) return Refuse(refusal);

            Pay(player, Buildings.EffectiveCost(building, discount));
            hex.Building = building.Id;

            // A new building takes its workers from the idle people, if there are enough.
            hex.Workers = 0;
            var isStaffed = Population.Of(player).Idle >= Population.WorkersPerBuilding;
            hex.Workers = isStaffed ? Population.WorkersPerBuilding : 0;
            if (!isStaffed) Notice?.Invoke("«" + building.Label + "» не работает: нет свободных жителей");

            RaiseChanged();

            return true;
        }

        public bool Demolish(string hexId)
        {
            var player = Human;
            var hex = player.FindHex(hexId);
            if (!IsBuildingAllowed || hex == null) return false;

            var refusal = BuildRules.DemolishRefusal(player, hex);
            if (refusal != null) return Refuse(refusal);

            BuildRules.Demolish(hex);
            RaiseChanged();

            return true;
        }

        /// <summary>Why the stronghold cannot cleanse soil right now, or <c>null</c> when it can.</summary>
        public string SoilCleanseBlock()
        {
            if (!IsBuildingAllowed) return "Очистка почвы доступна только в фазе строительства";

            return BuildRules.SoilCleanseRefusal(Human, _soilCleansedTurn == Turn);
        }

        /// <summary>
        ///     The stronghold's soil cleansing: one hex leaves the island, and the
        ///     toxicity of another drops to 0. It costs no resources and works once per turn.
        /// </summary>
        public bool CleanseSoil(string sacrificeHexId, string purifyHexId)
        {
            var block = SoilCleanseBlock();
            if (block != null) return Refuse(block);

            var player = Human;
            var sacrifice = player.FindHex(sacrificeHexId);
            var target = player.FindHex(purifyHexId);
            if (sacrifice == null || target == null) return false;

            var refusal = BuildRules.SacrificeRefusal(player, sacrifice) ??
                          BuildRules.PurifyRefusal(target, sacrificeHexId);
            if (refusal != null) return Refuse(refusal);

            BuildRules.CleanseSoil(player, sacrificeHexId, purifyHexId);
            _soilCleansedTurn = Turn;
            RaiseChanged();

            return true;
        }

        /// <summary>
        ///     Puts <paramref name="count" /> workers into the building on the hex, or
        ///     takes them out. People move between idle, the army and the buildings only
        ///     in the build phase: the tax phase has already rolled the dice of the
        ///     working buildings, and the clear phase has already fielded the army.
        /// </summary>
        public bool SetHexWorkers(string hexId, int count)
        {
            if (Outcome != null || Stage != GameStage.Play) return false;

            if (!IsBuildingAllowed) return Refuse(PopulationPhaseNotice);

            var refusal = Population.StaffRefusal(Human, hexId, count);
            if (refusal != null) return Refuse(refusal);

            Population.SetStaff(Human, hexId, count);
            RaiseChanged();

            return true;
        }

        /// <summary>Moves <paramref name="delta" /> idle people into the army, or soldiers back to idle when it is negative.</summary>
        public bool ChangeArmy(int delta)
        {
            if (Outcome != null || Stage != GameStage.Play) return false;

            if (!IsBuildingAllowed) return Refuse(PopulationPhaseNotice);

            var player = Human;
            if (delta > 0 && Population.Of(player).Idle <= 0) return Refuse("Нет свободных жителей");

            Population.SetArmySize(player, player.Army + delta);
            RaiseChanged();

            return true;
        }

        /// <summary>Science buys technologies. Nothing else spends it.</summary>
        public bool Research(TechId techId)
        {
            if (Outcome != null) return false;

            var player = Human;
            var tech = Techs.Get(techId);
            if (!Techs.IsAvailable(tech, Researched)) return Refuse("«" + tech.Label + "» пока недоступна");

            if (player.Resources[ResourceId.Science] < tech.Cost)
                return Refuse("Не хватает науки на «" + tech.Label + "»: нужно " + tech.Cost + " науки");

            Researched.Add(tech.Id);
            player.Techs += 1;
            player.Resources[ResourceId.Science] -= tech.Cost;
            RaiseChanged();

            return true;
        }

        private static void Pay(Player player, BuildCost cost)
        {
            player.Resources[ResourceId.Stone] -= cost.Stone;
            player.Resources[ResourceId.Wood] -= cost.Wood;
            player.Resources[ResourceId.Hammers] -= cost.Hammers;
        }
    }
}