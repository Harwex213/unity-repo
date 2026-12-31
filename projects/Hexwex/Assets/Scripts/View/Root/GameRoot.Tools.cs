using Hexwex.Core.Catalog;
using Hexwex.Core.Island;
using Hexwex.Core.Localization;
using Hexwex.Core.Model;
using Hexwex.View.Island;

namespace Hexwex.View.Root
{
    public partial class GameRoot
    {
        /// <summary>Clicking the armed card again disarms it, which is how the player cancels.</summary>
        public void ArmBuilding(BuildingId buildingId)
        {
            if (!Session.IsBuildingAllowed) return;

            var building = Buildings.Get(buildingId);
            if (!Buildings.IsUnlocked(Session.Human, building))
            {
                hud.ShowNotice(Loc.F("build.locked_until_boss", building.Label));

                return;
            }

            var next = ArmedBuilding == buildingId ? (BuildingId?)null : buildingId;
            ClearModes();
            ArmedBuilding = next;
            Redraw();
        }

        /// <summary>Arming a building and arming the wrecking ball are mutually exclusive.</summary>
        public void ToggleDemolish()
        {
            if (!Session.IsBuildingAllowed) return;

            var next = !DemolishMode;
            ClearModes();
            DemolishMode = next;
            Redraw();
        }

        /// <summary>The button arms the soil cleansing, and a second press cancels it.</summary>
        public void ToggleSoilCleanse()
        {
            if (SoilMode)
            {
                ClearModes();
                Redraw();

                return;
            }

            var block = Session.SoilCleanseBlock();
            if (block != null)
            {
                hud.ShowNotice(block);

                return;
            }

            ClearModes();
            SoilMode = true;
            Redraw();
        }

        /// <summary>Keeps the panel on a hex the player works with there. It never deselects, as a click on the hex does.</summary>
        public void SelectHex(string hexId)
        {
            ClearModes();
            SelectedHexId = hexId;
            Redraw();
        }

        private void OnHexClicked(string hexId)
        {
            if (hexId == null)
            {
                SelectedHexId = null;
                Redraw();

                return;
            }

            // On a rival's island a click only picks a hex to read about.
            if (IsReadonly)
            {
                SelectedHexId = SelectedHexId == hexId ? null : hexId;
                Redraw();

                return;
            }

            if (Session.Stage == GameStage.Setup)
            {
                Session.PlaceStronghold(hexId);

                return;
            }

            if (Session.IsBuildingAllowed && SoilMode)
            {
                PickSoilHex(hexId);

                return;
            }

            if (Session.IsBuildingAllowed && DemolishMode)
            {
                Session.Demolish(hexId);

                return;
            }

            if (Session.IsBuildingAllowed && ArmedBuilding.HasValue)
            {
                var building = Buildings.Get(ArmedBuilding.Value);
                Session.Build(hexId, building.Id);

                // The card stays armed for the next hex, unless the player just
                // spent the last of what it costs.
                if (!Buildings.CanAfford(Session.Human.Resources, building, Session.Effects.StoneDiscount))
                {
                    ArmedBuilding = null;
                    Redraw();
                }

                return;
            }

            SelectedHexId = SelectedHexId == hexId ? null : hexId;
            Redraw();
        }

        /// <summary>A hex click while the soil cleansing is armed: the sacrifice first, then the target.</summary>
        private void PickSoilHex(string hexId)
        {
            var player = Session.Human;
            var hex = player.FindHex(hexId);
            if (hex == null) return;

            if (SoilSacrificeHexId == null)
            {
                var refusal = BuildRules.SacrificeRefusal(player, hex);
                if (refusal != null)
                {
                    hud.ShowNotice(refusal);

                    return;
                }

                SoilSacrificeHexId = hexId;
                Redraw();

                return;
            }

            // A second click on the marked hex takes the mark back.
            if (hexId == SoilSacrificeHexId)
            {
                SoilSacrificeHexId = null;
                Redraw();

                return;
            }

            var sacrificeHexId = SoilSacrificeHexId;
            if (Session.CleanseSoil(sacrificeHexId, hexId))
            {
                // The destroyed hex is gone: nothing may point at it any more.
                if (SelectedHexId == sacrificeHexId) SelectedHexId = null;

                ClearModes();
                Redraw();
            }
        }

        private void ClearModes()
        {
            ArmedBuilding = null;
            DemolishMode = false;
            SoilMode = false;
            SoilSacrificeHexId = null;
            SelectedHexId = null;
        }

        private HexMark MarkOf(HexTile hex)
        {
            if (IsReadonly)
                return hex.Id == SelectedHexId ? HexMark.Selected :
                    hex.Id == HoveredHexId ? HexMark.Hovered : HexMark.None;

            if (SoilMode && hex.Id == SoilSacrificeHexId) return HexMark.Sacrifice;

            if (hex.Id == SelectedHexId) return HexMark.Selected;

            if (hex.Id == HoveredHexId) return HexMark.Hovered;

            if (ArmedBuilding.HasValue && Session.IsBuildingAllowed)
            {
                var building = Buildings.Get(ArmedBuilding.Value);
                if (BuildRules.BuildRefusal(Session.Human, hex, building, Session.Effects.StoneDiscount) == null)
                    return HexMark.Allowed;
            }

            return HexMark.None;
        }
    }
}