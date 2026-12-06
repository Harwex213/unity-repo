using Hexwex.Core.Localization;
using Hexwex.Core.Model;

namespace Hexwex.Core.Catalog
{
    /// <summary>A biome. Its texts are in the <c>biome</c> table under <c>biome.&lt;key&gt;.*</c>.</summary>
    public sealed class Biome
    {
        /// <summary>Fill of the hex, as the prototype's <c>#rrggbb</c>.</summary>
        public readonly string Color;

        /// <summary>Darker rim of the hex.</summary>
        public readonly string EdgeColor;

        public readonly BiomeId Id;

        /// <summary>The spec's spelling, which also names the source art (<c>biomes/forrest.webp</c>) and the texts.</summary>
        public readonly string Key;

        public Biome(BiomeId id, string key, string color, string edgeColor)
        {
            Id = id;
            Key = key;
            Color = color;
            EdgeColor = edgeColor;
        }

        public string Label => Loc.T("biome." + Key + ".name");

        public string Description => Loc.T("biome." + Key + ".description");
    }
}
