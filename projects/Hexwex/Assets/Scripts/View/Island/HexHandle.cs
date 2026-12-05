using UnityEngine;

namespace Hexwex.View.Island
{
    /// <summary>Marks the collider of a hex, so a raycast can name the hex it hit.</summary>
    public sealed class HexHandle : MonoBehaviour
    {
        public string HexId;
    }
}