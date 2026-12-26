using System;
using Hexwex.Core.Battle;
using Hexwex.Core.Catalog;
using UnityEngine;

namespace Hexwex.View.Catalog
{
    /// <summary>
    ///     Lays the Ostrov config over the buildings and the units before the first scene:
    ///     <c>Resources/Config/buildings.json</c>, a copy of a version of the editor in
    ///     <c>javascript/ostrov-config/data/configs</c> (the Editor menu
    ///     <c>Hexwex/Import Ostrov Config</c> refreshes it). The Editor loads it too
    ///     (<c>BuildingConfigEditorBoot</c>), so edit-mode tools and tests see the same
    ///     numbers. Without the file, or with a broken one, the prototype's numbers stand.
    /// </summary>
    public static class BuildingConfigBoot
    {
        public const string ResourcePath = "Config/buildings";

        [RuntimeInitializeOnLoadMethod(RuntimeInitializeLoadType.BeforeSceneLoad)]
        public static void Load()
        {
            Buildings.Install(Read());
            Units.Install(ReadUnits());
            foreach (var warning in Buildings.Warnings) Debug.LogWarning("Ostrov config: " + warning);
            foreach (var warning in Units.Warnings) Debug.LogWarning("Ostrov config: " + warning);
        }

        /// <summary>The buildings of the config in Resources, or <c>null</c> when there is none or it cannot be read.</summary>
        public static BuildingConfig Read()
        {
            return Read(BuildingConfig.Parse);
        }

        /// <summary>The units of the same config, or <c>null</c> when it has none or cannot be read.</summary>
        public static UnitConfig ReadUnits()
        {
            return Read(UnitConfig.Parse);
        }

        private static T Read<T>(Func<string, T> parse) where T : class
        {
            var asset = Resources.Load<TextAsset>(ResourcePath);
            if (asset == null) return null;

            try
            {
                return parse(asset.text);
            }
            catch (FormatException error)
            {
                Debug.LogError("Ostrov config: " + error.Message);

                return null;
            }
        }
    }
}
