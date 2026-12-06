using System.Collections.Generic;
using Hexwex.Core.Localization;
using Hexwex.Core.Model;

namespace Hexwex.Core.Catalog
{
    public sealed class Building
    {
        /// <summary>Faces every copy of this building has, whatever it stands on.</summary>
        public Face[] BaseFaces;

        /// <summary>The extra face a biome adds. A biome missing here cannot host the building.</summary>
        public Dictionary<BiomeId, Face> BiomeFaces;

        public BuildCost Cost;
        public BuildingId Id;

        /// <summary>The prototype's id, which also names the art (<c>masons-guild.png</c> for <c>masons_guild</c>) and the texts.</summary>
        public string Key;

        public string Label => Loc.T("building." + Key + ".name");

        /// <summary>
        ///     A trophy building is unlocked by defeating the boss, not by research. It
        ///     is left out of the hex suggestions and of the rivals' starting islands.
        /// </summary>
        public bool Trophy;

        /// <summary>The resource this building exists for, shown as its purpose in the UI.</summary>
        public ResourceId Yields;

        /// <summary>The file name of the building's icon and hex sprite in the prototype's assets.</summary>
        public string ArtName => Key.Replace('_', '-');
    }
}