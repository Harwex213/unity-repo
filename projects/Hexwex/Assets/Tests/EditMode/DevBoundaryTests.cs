using System;
using System.Collections.Generic;
using System.IO;
using System.Linq;
using Hexwex.Dev.EditorTools;
using Hexwex.EditorTools;
using NUnit.Framework;
using UnityEditor;
using UnityEngine;

namespace Hexwex.Core.Tests
{
    /// <summary>
    /// The line between production and dev holds: the game never depends on dev code,
    /// dev code stays out of release builds, and no dev scene is in the build list.
    /// </summary>
    public sealed class DevBoundaryTests
    {
        [Serializable]
        private sealed class AsmdefData
        {
            public string name;
            public string[] references = new string[0];
            public string[] defineConstraints = new string[0];
        }

        private static string Project
        {
            get { return Path.GetDirectoryName(Application.dataPath); }
        }

        private static IEnumerable<(string path, AsmdefData data)> Asmdefs(string folder)
        {
            return Directory.GetFiles(Path.Combine(Project, folder), "*.asmdef", SearchOption.AllDirectories)
                .Select(path => (path, JsonUtility.FromJson<AsmdefData>(File.ReadAllText(path))));
        }

        /// <summary>The names and GUIDs a reference to a dev assembly can be written as.</summary>
        private static HashSet<string> DevAssemblyReferences()
        {
            HashSet<string> names = new HashSet<string>();
            foreach ((string path, AsmdefData data) in Asmdefs("Assets/Dev"))
            {
                names.Add(data.name);
                string guid = AssetDatabase.AssetPathToGUID(path.Substring(Project.Length + 1).Replace('\\', '/'));
                if (!string.IsNullOrEmpty(guid))
                {
                    names.Add("GUID:" + guid);
                }
            }

            return names;
        }

        [Test]
        public void ThereAreDevAssemblies()
        {
            CollectionAssert.IsSupersetOf(Asmdefs("Assets/Dev").Select(item => item.data.name).ToList(), new[] { "Hexwex.Dev", "Hexwex.Dev.Editor" });
        }

        [Test]
        public void ProductionNeverReferencesDevAssemblies()
        {
            HashSet<string> dev = DevAssemblyReferences();
            foreach ((string path, AsmdefData data) in Asmdefs("Assets/Scripts"))
            {
                List<string> wrong = data.references.Where(dev.Contains).ToList();
                Assert.IsEmpty(wrong, data.name + " references dev code: " + string.Join(", ", wrong));
            }
        }

        [Test]
        public void ProductionScriptsDoNotNameDevNamespaces()
        {
            List<string> wrong = Directory.GetFiles(Path.Combine(Project, "Assets/Scripts"), "*.cs", SearchOption.AllDirectories)
                // Comments may talk about the dev code; code may not use it.
                .Where(path => File.ReadAllLines(path).Any(line => !line.TrimStart().StartsWith("//") && line.Contains("Hexwex.Dev")))
                .Select(path => path.Substring(Project.Length + 1))
                .ToList();

            Assert.IsEmpty(wrong, "Production scripts that name Hexwex.Dev: " + string.Join(", ", wrong));
        }

        [Test]
        public void TheDevRuntimeAssemblyIsLeftOutOfReleaseBuilds()
        {
            AsmdefData dev = Asmdefs("Assets/Dev").Select(item => item.data).Single(data => data.name == "Hexwex.Dev");

            // In the Editor always; in a player only when the dev define is set.
            CollectionAssert.AreEqual(new[] { "UNITY_EDITOR || " + DevBoundary.Define }, dev.defineConstraints);
        }

        [Test]
        public void NoDevSceneIsInTheBuildList()
        {
            Assert.IsEmpty(DevBoundary.DevScenesInBuild(EditorBuildSettings.scenes));
        }

        [Test]
        public void DevAssetsHaveNoFolderThatShipsAnyway()
        {
            // Unity puts every Resources and StreamingAssets folder into every build, wherever it is.
            List<string> wrong = Directory.GetDirectories(Path.Combine(Project, DevBoundary.DevRoot), "*", SearchOption.AllDirectories)
                .Where(path => Path.GetFileName(path) == "Resources" || Path.GetFileName(path) == "StreamingAssets")
                .Select(path => path.Substring(Project.Length + 1))
                .ToList();

            Assert.IsEmpty(wrong, "These folders would ship dev assets in a release build: " + string.Join(", ", wrong));
        }

        [Test]
        public void TheBuildGuardKnowsADevSceneFromAGameScene()
        {
            EditorBuildSettingsScene[] scenes =
            {
                new EditorBuildSettingsScene("Assets/Scenes/Island.unity", true),
                new EditorBuildSettingsScene("Assets/Dev/Scenes/Sandbox.unity", true),
                new EditorBuildSettingsScene("Assets/Dev/Scenes/Off.unity", false),
            };

            CollectionAssert.AreEqual(new[] { "Assets/Dev/Scenes/Sandbox.unity" }, DevBoundary.DevScenesInBuild(scenes));
            Assert.IsFalse(DevBoundary.IsDev("Assets/Development/Island.unity"));
        }

        [Test]
        public void TheReportCountsCodeAndDevBlocks()
        {
            CodeReport.AssemblyStats stats = new CodeReport.AssemblyStats();
            string[] file =
            {
                "using UnityEngine;",
                "",
                "/// <summary>A comment.</summary>",
                "public class A",
                "{",
                "#if UNITY_EDITOR",
                "    void Cheat() { }",
                "#endif",
                "    /* a",
                "       block */",
                "}",
            };

            CodeReport.Count(file, stats);

            Assert.AreEqual(1, stats.Files);
            Assert.AreEqual(11, stats.Lines);
            Assert.AreEqual(5, stats.Code);
            Assert.AreEqual(1, stats.DevBlockCode);
        }

        [Test]
        public void EveryScriptIsCounted()
        {
            CodeReport.Report report = CodeReport.Build();

            Assert.IsFalse(report.Assemblies.Any(assembly => assembly.Kind == CodeReport.Kind.Unassigned), "Scripts outside any assembly end up in Assembly-CSharp");
            Assert.Greater(report.CodeOf(CodeReport.Kind.Production), 0);
            Assert.Greater(report.CodeOf(CodeReport.Kind.Dev), 0);
            CollectionAssert.Contains(report.DevScenes, "Assets/Dev/Scenes/IslandGenerator.unity");
        }
    }
}
