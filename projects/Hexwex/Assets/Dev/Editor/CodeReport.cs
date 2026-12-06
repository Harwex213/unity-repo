using System;
using System.Collections.Generic;
using System.IO;
using System.Linq;
using System.Text;
using System.Text.RegularExpressions;
using UnityEditor;
using UnityEngine;

namespace Hexwex.Dev.EditorTools
{
    /// <summary>
    /// How much of the code is the game and how much was written only to build it.
    ///
    /// Every script belongs to the assembly of the nearest <c>.asmdef</c> above it, and
    /// the assembly says what kind of code it is:
    ///
    /// - production: runtime code under <c>Assets/Scripts</c>, the code the game ships;
    /// - tooling: editor-only code under <c>Assets/Scripts</c>, the project's own pipeline;
    /// - dev: code under <c>Assets/Dev</c>, runtime or editor, for dev scenes and tools;
    /// - tests: code under <c>Assets/Tests</c>.
    ///
    /// Inside production files, lines in an <c>#if UNITY_EDITOR</c>, <c>HEXWEX_DEV</c> or
    /// <c>DEVELOPMENT_BUILD</c> block are dev code too, and are counted on their own.
    /// A line of code is a line that is neither blank nor only a comment.
    ///
    /// "Hexwex → Dev → Code Report" logs the report and writes <c>Docs/code-report.md</c>.
    /// From the command line, with the Editor closed:
    /// <c>Unity -batchmode -quit -projectPath . -executeMethod Hexwex.Dev.EditorTools.CodeReport.WriteFromCommandLine</c>
    /// </summary>
    public static class CodeReport
    {
        public const string ReportPath = "Docs/code-report.md";

        private static readonly Regex DevCondition = new Regex(@"\b(UNITY_EDITOR|HEXWEX_DEV|DEVELOPMENT_BUILD)\b");

        public enum Kind
        {
            Production,
            Tooling,
            Dev,
            Tests,
            Unassigned,
        }

        public sealed class AssemblyStats
        {
            public string Name;
            public string Folder;
            public Kind Kind;
            public int Files;
            public int Code;
            public int Lines;
            /// <summary>Code lines inside dev-only <c>#if</c> blocks.</summary>
            public int DevBlockCode;
        }

        public sealed class Report
        {
            public List<AssemblyStats> Assemblies = new List<AssemblyStats>();
            public List<string> BuildScenes = new List<string>();
            public List<string> DevScenes = new List<string>();
            public List<string> OtherScenes = new List<string>();

            public int CodeOf(Kind kind)
            {
                return Assemblies.Where(assembly => assembly.Kind == kind).Sum(assembly => assembly.Code);
            }

            public int DevBlockCode
            {
                get { return Assemblies.Where(assembly => assembly.Kind == Kind.Production).Sum(assembly => assembly.DevBlockCode); }
            }
        }

        [Serializable]
        private sealed class AsmdefData
        {
            public string name;
            public string[] includePlatforms;
        }

        [MenuItem("Hexwex/Dev/Code Report")]
        public static void ShowAndWrite()
        {
            Report report = Build();
            string markdown = ToMarkdown(report);
            Write(markdown);
            Debug.Log(Summary(report) + "\nWritten to " + ReportPath + ".");
        }

        /// <summary>The entry point for <c>-executeMethod</c>.</summary>
        public static void WriteFromCommandLine()
        {
            Report report = Build();
            Write(ToMarkdown(report));
            Debug.Log(Summary(report));
        }

        public static Report Build()
        {
            string assets = Application.dataPath.Replace('\\', '/');
            string project = Path.GetDirectoryName(assets).Replace('\\', '/');

            // Every assembly definition, by folder.
            Dictionary<string, AssemblyStats> byFolder = new Dictionary<string, AssemblyStats>();
            foreach (string file in Directory.GetFiles(assets, "*.asmdef", SearchOption.AllDirectories))
            {
                AsmdefData data = JsonUtility.FromJson<AsmdefData>(File.ReadAllText(file));
                string folder = Relative(project, Path.GetDirectoryName(file));
                bool isEditorOnly = data.includePlatforms != null && data.includePlatforms.Length == 1 && data.includePlatforms[0] == "Editor";
                byFolder[folder] = new AssemblyStats { Name = data.name, Folder = folder, Kind = KindOf(folder, isEditorOnly) };
            }

            AssemblyStats unassigned = new AssemblyStats { Name = "Assembly-CSharp", Folder = "Assets", Kind = Kind.Unassigned };
            foreach (string file in Directory.GetFiles(assets, "*.cs", SearchOption.AllDirectories))
            {
                string path = Relative(project, file);
                AssemblyStats owner = OwnerOf(path, byFolder) ?? unassigned;
                Count(File.ReadAllLines(file), owner);
            }

            Report report = new Report();
            report.Assemblies.AddRange(byFolder.Values.OrderBy(assembly => assembly.Kind).ThenBy(assembly => assembly.Name));
            if (unassigned.Files > 0)
            {
                report.Assemblies.Add(unassigned);
            }

            HashSet<string> inBuild = new HashSet<string>(EditorBuildSettings.scenes.Where(scene => scene.enabled).Select(scene => scene.path));
            foreach (string scene in Directory.GetFiles(assets, "*.unity", SearchOption.AllDirectories).Select(file => Relative(project, file)).OrderBy(path => path))
            {
                if (inBuild.Contains(scene))
                {
                    report.BuildScenes.Add(scene);
                }
                else if (scene.StartsWith("Assets/Dev/", StringComparison.Ordinal))
                {
                    report.DevScenes.Add(scene);
                }
                else
                {
                    report.OtherScenes.Add(scene);
                }
            }

            return report;
        }

        public static string Summary(Report report)
        {
            int production = report.CodeOf(Kind.Production);
            int dev = report.CodeOf(Kind.Dev);
            int all = report.Assemblies.Sum(assembly => assembly.Code);

            return "Hexwex code: production " + production + " lines (" + Share(production, all) + ", of them " + report.DevBlockCode + " in dev blocks), "
                + "dev " + dev + " (" + Share(dev, all) + "), "
                + "tooling " + report.CodeOf(Kind.Tooling) + ", tests " + report.CodeOf(Kind.Tests) + ". "
                + "Scenes: " + report.BuildScenes.Count + " in the build, " + report.DevScenes.Count + " dev, " + report.OtherScenes.Count + " other.";
        }

        public static string ToMarkdown(Report report)
        {
            int all = report.Assemblies.Sum(assembly => assembly.Code);
            StringBuilder text = new StringBuilder();
            text.AppendLine("# Hexwex code report");
            text.AppendLine();
            text.AppendLine("Generated by **Hexwex → Dev → Code Report** on " + DateTime.Now.ToString("yyyy-MM-dd HH:mm") + ". Do not edit by hand.");
            text.AppendLine("A line of code is a line that is neither blank nor only a comment.");
            text.AppendLine();
            text.AppendLine("## By kind");
            text.AppendLine();
            text.AppendLine("| Kind | Ships in a release build | Lines of code | Share |");
            text.AppendLine("|---|---|---:|---:|");
            foreach (Kind kind in new[] { Kind.Production, Kind.Dev, Kind.Tooling, Kind.Tests, Kind.Unassigned })
            {
                int code = report.CodeOf(kind);
                if (kind == Kind.Unassigned && code == 0)
                {
                    continue;
                }

                text.AppendLine("| " + Describe(kind) + " | " + (kind == Kind.Production ? "yes" : "no") + " | " + code + " | " + Share(code, all) + " |");
            }

            text.AppendLine();
            text.AppendLine("Dev code inside production files (`#if UNITY_EDITOR`, `HEXWEX_DEV` or `DEVELOPMENT_BUILD` blocks): **" + report.DevBlockCode + "** lines, counted in production above.");
            text.AppendLine();
            text.AppendLine("## By assembly");
            text.AppendLine();
            text.AppendLine("| Assembly | Folder | Kind | Files | Lines of code | All lines | In dev blocks |");
            text.AppendLine("|---|---|---|---:|---:|---:|---:|");
            foreach (AssemblyStats assembly in report.Assemblies)
            {
                text.AppendLine("| " + assembly.Name + " | `" + assembly.Folder + "` | " + Describe(assembly.Kind) + " | " + assembly.Files + " | " + assembly.Code + " | " + assembly.Lines + " | " + assembly.DevBlockCode + " |");
            }

            text.AppendLine();
            text.AppendLine("## Scenes");
            text.AppendLine();
            Scenes(text, "In the build", report.BuildScenes);
            Scenes(text, "Dev scenes (`Assets/Dev/Scenes`, never in a release build)", report.DevScenes);
            Scenes(text, "Neither (move to `Assets/Dev/Scenes` or delete)", report.OtherScenes);

            return text.ToString();
        }

        /// <summary>Counts one file into its assembly: its lines, its code, and the code in dev-only blocks.</summary>
        public static void Count(IEnumerable<string> lines, AssemblyStats owner)
        {
            owner.Files += 1;
            // One entry per open #if: whether it, or a block around it, is dev-only.
            Stack<bool> devBlocks = new Stack<bool>();
            bool inBlockComment = false;
            foreach (string raw in lines)
            {
                owner.Lines += 1;
                string line = raw.Trim();

                if (line.StartsWith("#if", StringComparison.Ordinal))
                {
                    bool outer = devBlocks.Count > 0 && devBlocks.Peek();
                    devBlocks.Push(outer || DevCondition.IsMatch(line));
                    continue;
                }

                if (line.StartsWith("#endif", StringComparison.Ordinal))
                {
                    if (devBlocks.Count > 0)
                    {
                        devBlocks.Pop();
                    }

                    continue;
                }

                if (line.StartsWith("#", StringComparison.Ordinal))
                {
                    continue;
                }

                if (inBlockComment)
                {
                    inBlockComment = !line.Contains("*/");
                    continue;
                }

                if (line.StartsWith("/*", StringComparison.Ordinal))
                {
                    inBlockComment = !line.Contains("*/");
                    continue;
                }

                if (line.Length == 0 || line.StartsWith("//", StringComparison.Ordinal))
                {
                    continue;
                }

                owner.Code += 1;
                if (devBlocks.Count > 0 && devBlocks.Peek())
                {
                    owner.DevBlockCode += 1;
                }
            }
        }

        private static Kind KindOf(string folder, bool isEditorOnly)
        {
            if (folder.StartsWith("Assets/Dev", StringComparison.Ordinal))
            {
                return Kind.Dev;
            }

            if (folder.StartsWith("Assets/Tests", StringComparison.Ordinal))
            {
                return Kind.Tests;
            }

            return isEditorOnly ? Kind.Tooling : Kind.Production;
        }

        private static AssemblyStats OwnerOf(string path, Dictionary<string, AssemblyStats> byFolder)
        {
            string folder = Path.GetDirectoryName(path)?.Replace('\\', '/');
            while (!string.IsNullOrEmpty(folder))
            {
                if (byFolder.TryGetValue(folder, out AssemblyStats owner))
                {
                    return owner;
                }

                folder = Path.GetDirectoryName(folder)?.Replace('\\', '/');
            }

            return null;
        }

        private static string Describe(Kind kind)
        {
            switch (kind)
            {
                case Kind.Production: return "Production";
                case Kind.Dev: return "Dev";
                case Kind.Tooling: return "Editor tooling";
                case Kind.Tests: return "Tests";
                default: return "No assembly (Assembly-CSharp)";
            }
        }

        private static void Scenes(StringBuilder text, string title, List<string> scenes)
        {
            text.AppendLine("**" + title + ":** " + (scenes.Count == 0 ? "none" : string.Join(", ", scenes.Select(scene => "`" + scene + "`"))));
            text.AppendLine();
        }

        private static string Share(int part, int all)
        {
            return all > 0 ? (100.0 * part / all).ToString("0") + "%" : "0%";
        }

        private static string Relative(string root, string path)
        {
            string normal = path.Replace('\\', '/');

            return normal.StartsWith(root + "/", StringComparison.Ordinal) ? normal.Substring(root.Length + 1) : normal;
        }

        private static void Write(string markdown)
        {
            string path = Path.Combine(Path.GetDirectoryName(Application.dataPath), ReportPath);
            Directory.CreateDirectory(Path.GetDirectoryName(path));
            File.WriteAllText(path, markdown);
        }
    }
}
