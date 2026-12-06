using System;
using System.Collections.Generic;
using System.Linq;
using UnityEditor;
using UnityEditor.Build;
using UnityEditor.Build.Reporting;
using UnityEngine;

namespace Hexwex.EditorTools
{
    /// <summary>
    /// The line between the game and the things made to build it.
    ///
    /// Production lives in <c>Assets/Scripts</c> and <c>Assets/Scenes</c>. Dev scenes,
    /// dev code and dev assets live in <c>Assets/Dev</c>. The dev code compiles into
    /// <c>Hexwex.Dev</c>, which the Editor always has and a player build has only
    /// when <see cref="Define"/> is set: a release build cannot contain it.
    ///
    /// This class keeps the line at build time: a build without <see cref="Define"/>
    /// that lists a scene from <c>Assets/Dev</c> fails, since that scene's dev
    /// scripts would be missing from it. The tests in <c>DevBoundaryTests</c> keep
    /// the rest: production never references dev code.
    /// </summary>
    public sealed class DevBoundary : IPreprocessBuildWithReport
    {
        /// <summary>The folder everything dev-only lives in.</summary>
        public const string DevRoot = "Assets/Dev";
        /// <summary>The scripting define that lets a player build carry the dev code and dev scenes.</summary>
        public const string Define = "HEXWEX_DEV";

        public int callbackOrder
        {
            get { return 0; }
        }

        /// <summary>Whether a path is dev-only.</summary>
        public static bool IsDev(string assetPath)
        {
            string path = (assetPath ?? "").Replace('\\', '/');

            return path == DevRoot || path.StartsWith(DevRoot + "/", StringComparison.Ordinal);
        }

        /// <summary>The dev scenes the build list holds and enables.</summary>
        public static List<string> DevScenesInBuild(IEnumerable<EditorBuildSettingsScene> scenes)
        {
            return scenes.Where(scene => scene.enabled && IsDev(scene.path)).Select(scene => scene.path).ToList();
        }

        public void OnPreprocessBuild(BuildReport report)
        {
            bool isDevBuild = DefinesFor(report.summary.platformGroup).Contains(Define);
            List<string> devScenes = DevScenesInBuild(EditorBuildSettings.scenes);
            if (devScenes.Count > 0 && !isDevBuild)
            {
                throw new BuildFailedException(
                    "Dev scenes are in the build list, but this is not a dev build (" + Define + " is not defined): "
                    + string.Join(", ", devScenes)
                    + ". Take them out of the build list, or add " + Define + " to the scripting defines for a dev build.");
            }

            Debug.Log(isDevBuild
                ? "Hexwex: dev build. The dev code (" + DevRoot + ") is included, with " + devScenes.Count + " dev scene(s)."
                : "Hexwex: release build. No dev code or dev scenes are included.");
        }

        /// <summary>
        /// The scripting defines a build of the group gets: the player settings', and
        /// the active build profile's when there is one. The profile is read by
        /// reflection, since its API differs between editor versions.
        /// </summary>
        private static HashSet<string> DefinesFor(BuildTargetGroup group)
        {
            HashSet<string> defines = new HashSet<string>();
            string fromSettings = PlayerSettings.GetScriptingDefineSymbols(NamedBuildTarget.FromBuildTargetGroup(group));
            defines.UnionWith(fromSettings.Split(new[] { ';' }, StringSplitOptions.RemoveEmptyEntries).Select(define => define.Trim()));

            try
            {
                Type profileType = Type.GetType("UnityEditor.Build.Profile.BuildProfile, UnityEditor.CoreModule");
                object profile = profileType?.GetMethod("GetActiveBuildProfile")?.Invoke(null, null);
                if (profile?.GetType().GetProperty("scriptingDefines")?.GetValue(profile) is string[] fromProfile)
                {
                    defines.UnionWith(fromProfile.Select(define => define.Trim()));
                }
            }
            catch (Exception exception)
            {
                Debug.LogWarning("Hexwex: could not read the build profile's defines: " + exception.Message);
            }

            return defines;
        }
    }
}
