using Hexwex.Core.Model;

namespace Hexwex.Core.Catalog
{
    public sealed class Biome
    {
        /// <summary>Fill of the hex, as the prototype's <c>#rrggbb</c>.</summary>
        public readonly string Color;

        public readonly string Description;

        /// <summary>Darker rim of the hex.</summary>
        public readonly string EdgeColor;

        public readonly BiomeId Id;

        /// <summary>The spec's spelling, which also names the source art (<c>biomes/forrest.webp</c>).</summary>
        public readonly string Key;

        public readonly string Label;

        public Biome(BiomeId id, string key, string label, string description, string color, string edgeColor)
        {
            Id = id;
            Key = key;
            Label = label;
            Description = description;
            Color = color;
            EdgeColor = edgeColor;
        }
    }
}