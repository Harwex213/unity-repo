using System;
using System.Collections.Generic;
using System.IO;
using System.Linq;
using Hexwex.Core.Common;
using Hexwex.View.Catalog;
using UnityEditor;
using UnityEngine;

namespace Hexwex.EditorTools
{
    /// <summary>
    ///     Loads the Ostrov config in the Editor after every domain reload and whenever the
    ///     copy in Resources changes. <c>Hexwex/Import Ostrov Config</c> copies the newest
    ///     version of the editor (<c>javascript/ostrov-config/data/configs</c>) into the
    ///     project, so a build carries it.
    /// </summary>
    public sealed class BuildingConfigEditorBoot : AssetPostprocessor
    {
        private const string TargetAsset = "Assets/Resources/" + BuildingConfigBoot.ResourcePath + ".json";

        private const string ModulesAsset = "Assets/Resources/" + BuildingConfigBoot.ModulesPath + ".json";

        /// <summary>The editor's versions, from the project folder <c>projects/Hexwex</c>.</summary>
        private static string ConfigsFolder =>
            Path.GetFullPath(Path.Combine(Application.dataPath, "..", "..", "..", "javascript", "ostrov-config", "data",
                "configs"));

        [InitializeOnLoadMethod]
        private static void Load()
        {
            BuildingConfigBoot.Load();
        }

        private static void OnPostprocessAllAssets(string[] imported, string[] deleted, string[] moved, string[] movedFrom)
        {
            if (imported.Concat(deleted).Any(path => path == TargetAsset || path == ModulesAsset)) BuildingConfigBoot.Load();
        }

        [MenuItem("Hexwex/Import Ostrov Config")]
        public static void Import()
        {
            var source = NewestVersion();
            if (source == null)
            {
                EditorUtility.DisplayDialog("Import Ostrov Config", "No config versions in " + ConfigsFolder + ".", "OK");

                return;
            }

            Directory.CreateDirectory(Path.GetDirectoryName(TargetAsset));
            File.Copy(source, TargetAsset, true);
            AssetDatabase.ImportAsset(TargetAsset, ImportAssetOptions.ForceUpdate);
            Debug.Log("Ostrov config: imported " + source);
        }

        /// <summary>The file of the highest version that <c>index.json</c> lists, or <c>null</c>.</summary>
        public static string NewestVersion()
        {
            var index = Path.Combine(ConfigsFolder, "index.json");
            if (!File.Exists(index)) return null;

            try
            {
                if (!(Json.Parse(File.ReadAllText(index)) is Dictionary<string, object> root) ||
                    !(root.TryGetValue("versions", out var value) && value is List<object> versions))
                    return null;

                var newest = versions.OfType<double>().Where(version => version >= 1).DefaultIfEmpty(0).Max();
                var file = Path.Combine(ConfigsFolder, (int)newest + ".json");

                return newest >= 1 && File.Exists(file) ? file : null;
            }
            catch (FormatException)
            {
                return null;
            }
        }
    }
}
