using Hexwex.Core.Model;

namespace Hexwex.Core.Battle.Level
{
    /// <summary>
    ///     A hex that joined the player's island in battle, in the player's own axial
    ///     coordinates: the island keeps exactly the shape it had at the end of the battle.
    /// </summary>
    public sealed class AnnexedHex
    {
        public BiomeId Biome;
        public int Q;
        public int R;
        public int Toxicity;
    }
}