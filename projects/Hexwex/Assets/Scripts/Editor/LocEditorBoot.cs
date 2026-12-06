using Hexwex.View.Localization;
using UnityEditor;

namespace Hexwex.EditorTools
{
    /// <summary>
    ///     Loads the text tables in the Editor after every domain reload, so edit-mode
    ///     tools and tests read real text instead of <c>[key]</c>. It reloads them when
    ///     a table changes, so an edit in a CSV shows on the next redraw.
    /// </summary>
    public sealed class LocEditorBoot : AssetPostprocessor
    {
        [InitializeOnLoadMethod]
        private static void Load()
        {
            LocBoot.Load();
        }

        private static void OnPostprocessAllAssets(string[] imported, string[] deleted, string[] moved, string[] movedFrom)
        {
            foreach (var path in imported)
                if (path.Contains("/Resources/" + LocBoot.Folder + "/") && path.EndsWith(".csv"))
                {
                    LocBoot.Load();

                    return;
                }
        }
    }
}
