using System.Collections.Generic;
using Hexwex.Core.Localization;
using Hexwex.Core.Model;

namespace Hexwex.Core.Catalog
{
    public sealed class Building
    {
        /// <summary>The biomes that can host the building.</summary>
        public readonly HashSet<BiomeId> Biomes = new();

        /// <summary>
        ///     Index of the face the biome adds in <see cref="Dice" />. Only the dice written
        ///     in the code have one; a die from the config has none.
        /// </summary>
        public readonly Dictionary<BiomeId, int> BiomeFaceIndex = new();

        /// <summary>
        ///     The die of the building on each biome. A biome missing here gives no die: the
        ///     building stands there and rolls nothing, as a booster or a defence does.
        /// </summary>
        public readonly Dictionary<BiomeId, Face[]> Dice = new();

        public BuildCost Cost;
        public BuildingId Id;

        /// <summary>The prototype's id, which also names the art (<c>masons-guild.png</c> for <c>masons_guild</c>) and the texts.</summary>
        public string Key;

        /// <summary>
        ///     A building of the Ostrov config that has no model and no rules of its own yet.
        ///     It stands as a simple figure, and the generated islands leave it out.
        /// </summary>
        public bool Mock;

        /// <summary>
        ///     A trophy building is unlocked by defeating the boss, not by research. It
        ///     is left out of the hex suggestions and of the rivals' starting islands.
        /// </summary>
        public bool Trophy;

        /// <summary>The resource this building exists for, shown as its purpose in the UI. None for a booster or a defence.</summary>
        public ResourceId? Yields;

        public string Label => Loc.T("building." + Key + ".name");

        /// <summary>Whether the building rolls a die on at least one biome.</summary>
        public bool HasDie => Dice.Count > 0;

        /// <summary>The file name of the building's icon and hex sprite in the prototype's assets.</summary>
        public string ArtName => Key.Replace('_', '-');
    }
}
