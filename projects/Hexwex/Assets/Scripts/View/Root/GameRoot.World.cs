using Hexwex.Core.Globe;
using Hexwex.View.Cameras;
using Hexwex.View.Globe;
using UnityEngine;
using UnityEngine.InputSystem;

namespace Hexwex.View.Root
{
    public partial class GameRoot
    {
        /// <summary>
        ///     Opens a player's island from the players list: a rival's read-only, or the
        ///     player's own with <c>null</c> or their own id. The build and scout phases
        ///     allow it; the tax phase and the battle keep the player at home.
        /// </summary>
        public void ViewIsland(string playerId)
        {
            if (!CanSwitchPage) return;

            var next = playerId == Session.Human.Id ? null : playerId;
            ClearModes();
            HoveredHexId = null;
            if (ShowWorld) SetWorldShown(false);

            SetViewedPlayer(next);
            Redraw();
        }

        /// <summary>Another island has other hexes under the same ids, so the view is built again.</summary>
        private void SetViewedPlayer(string playerId)
        {
            if (playerId == ViewedPlayerId) return;

            ViewedPlayerId = playerId;
            islandView.Clear();
        }

        public void ToggleWorld()
        {
            if (!CanSwitchPage) return;

            ClearModes();
            SetViewedPlayer(null);
            if (!ShowWorld && SelectedCellId == null) SelectedCellId = Session.Human.CellId;

            SetWorldShown(!ShowWorld);
            Redraw();
        }

        public void ScoutSelected()
        {
            if (SelectedCellId != null) Session.Scout(SelectedCellId);
        }

        public void FlyToSelected()
        {
            if (SelectedCellId != null) Session.MoveIsland(SelectedCellId);
        }

        /// <summary>
        ///     Swaps the island for the globe and back. Each keeps its own camera, so
        ///     coming back finds the view as it was left.
        /// </summary>
        private void SetWorldShown(bool show)
        {
            if (show != ShowWorld)
            {
                if (show)
                {
                    _islandOrbit = cameraRig.Current;
                    _islandSunRotation = sun.transform.rotation;
                    var home = Session.World.Get(Session.Human.CellId);
                    var direction = home != null ? globeView.DirectionOf(home) : Vector3.back;
                    // Seen a little from the side, so what stands on the cells reads as standing.
                    var tiltAxis = Vector3.Cross(direction, Vector3.up);
                    if (tiltAxis.sqrMagnitude > 0.01f)
                        direction = Quaternion.AngleAxis(-14f, tiltAxis.normalized) * direction;

                    cameraRig.Current = _globeOrbit ??
                                        CameraRig.AroundSphere(globeView.transform.position, direction,
                                            GlobeView.Radius);
                }
                else
                {
                    _globeOrbit = cameraRig.Current;
                    sun.transform.rotation = _islandSunRotation;
                    if (_islandOrbit.HasValue) cameraRig.Current = _islandOrbit.Value;
                }
            }

            ShowWorld = show;
            HoveredHexId = null;
            HoveredCellId = null;
            ApplyPages();
        }

        private CellMark CellMarkOf(WorldCell cell)
        {
            if (cell.Id == SelectedCellId) return CellMark.Selected;

            if (cell.Id == HoveredCellId) return CellMark.Hovered;

            return _reachable.Contains(cell.Id) ? CellMark.Reachable : CellMark.None;
        }

        /// <summary>The pointer over the globe: hovering names a cell, a click selects it.</summary>
        private void UpdateWorld(Mouse mouse, Vector2 pointer, bool overUi)
        {
            var hovered = overUi ? null : globeView.Pick(worldCamera.ScreenPointToRay(pointer));
            if (hovered != HoveredCellId)
            {
                HoveredCellId = hovered;
                RenderScene();
                hud.RefreshHexPanel();
            }

            if (mouse.leftButton.wasPressedThisFrame && !overUi && hovered != null)
            {
                SelectedCellId = hovered;
                Redraw();
            }
        }
    }
}