using UnityEngine;

namespace Hexwex.Dev
{
    /// <summary>
    /// Marks a scene as a dev scene, for anyone who opens it: a sandbox for building
    /// the game, never part of a release build. "Hexwex → Dev → New Dev Scene…"
    /// puts one in every new dev scene.
    /// </summary>
    [AddComponentMenu("Hexwex/Dev/Dev Scene Note")]
    public sealed class DevSceneNote : MonoBehaviour
    {
        [TextArea(2, 6)]
        public string Note = "A dev scene: not part of the game, never in a release build. Its scripts belong in Assets/Dev/Scripts (assembly Hexwex.Dev).";
    }
}
