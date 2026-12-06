using System.Linq;
using Hexwex.Core.Localization;
using UnityEngine;

namespace Hexwex.View.Localization
{
    /// <summary>
    ///     Loads the text tables into <see cref="Loc" />: every CSV file in
    ///     <c>Resources/Localization</c>, before the first scene. The Editor loads them
    ///     too (<c>LocEditorBoot</c>), so edit-mode tools and tests see the same text.
    ///
    ///     The language is the player's choice when they made one, else the system's.
    ///     A language without a table, or a text not yet translated, falls back to
    ///     Russian.
    /// </summary>
    public static class LocBoot
    {
        public const string Folder = "Localization";
        public const string LanguagePref = "hexwex.language";

        [RuntimeInitializeOnLoadMethod(RuntimeInitializeLoadType.BeforeSceneLoad)]
        public static void Load()
        {
            Loc.Install(ReadTables(), PlayerPrefs.GetString(LanguagePref, SystemLanguageCode()));
        }

        /// <summary>Switches the language and remembers it for the next start.</summary>
        public static void SetLanguage(string language)
        {
            PlayerPrefs.SetString(LanguagePref, language);
            Loc.SetLanguage(language);
        }

        public static StringTable ReadTables()
        {
            var table = new StringTable();
            // By name, so a duplicate key is always reported against the same file.
            foreach (var asset in Resources.LoadAll<TextAsset>(Folder).OrderBy(asset => asset.name))
                table.AddCsv(asset.text, asset.name + ".csv");

            return table;
        }

        private static string SystemLanguageCode()
        {
            switch (Application.systemLanguage)
            {
                case SystemLanguage.Russian:
                case SystemLanguage.Ukrainian:
                case SystemLanguage.Belarusian:
                    return "ru";
                default:
                    return "en";
            }
        }
    }
}
