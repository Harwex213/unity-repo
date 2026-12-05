using UnityEngine;

namespace Hexwex.View.Battle
{
    /// <summary>Marks the collider of a hex of a battle island, so a raycast can name it.</summary>
    public sealed class BattleHexHandle : MonoBehaviour
    {
        public int Island;
        public int Hex;
    }
}