using System;
using System.Collections.Generic;
using System.Globalization;

namespace Hexwex.Core.Localization
{
    /// <summary>
    ///     Every player-facing text of the game, by key. Code never holds the text itself:
    ///
    ///     <code>
    ///     Loc.T("hud.world.no_hex")                     // "Гекс не выбран"
    ///     Loc.F("build.no_resources", building.Label)  // "Не хватает ресурсов на «{0}»"
    ///     Loc.Count("common.turns", 3)                 // "3 хода" — reads common.turns.one/few/many
    ///     </code>
    ///
    ///     The texts are in the CSV tables of <c>Assets/Resources/Localization</c>; the
    ///     view loads them at start (<c>LocBoot</c>). A text missing from the current
    ///     language falls back to Russian, the language the game is written in. A key
    ///     missing everywhere shows as <c>[key]</c> and is remembered in <see cref="Missing" />.
    ///
    ///     Texts are read when shown, never cached in fields, so switching the language
    ///     takes effect on the next redraw.
    /// </summary>
    public static class Loc
    {
        /// <summary>The language the game is written in. Every key has a text in it.</summary>
        public const string SourceLanguage = "ru";

        private static readonly HashSet<string> MissingKeys = new HashSet<string>();

        private static StringTable _table = new StringTable();

        public static string Language { get; private set; } = SourceLanguage;

        public static StringTable Table => _table;

        /// <summary>Keys asked for that no table has. Tests read it.</summary>
        public static IReadOnlyCollection<string> Missing => MissingKeys;

        /// <summary>Raised after <see cref="Install" /> or <see cref="SetLanguage" />, so open screens can redraw.</summary>
        public static event Action Changed;

        public static void Install(StringTable table, string language)
        {
            _table = table ?? new StringTable();
            MissingKeys.Clear();
            Language = string.IsNullOrEmpty(language) ? SourceLanguage : language;
            Changed?.Invoke();
        }

        public static void SetLanguage(string language)
        {
            Language = string.IsNullOrEmpty(language) ? SourceLanguage : language;
            Changed?.Invoke();
        }

        public static bool Has(string key)
        {
            return _table.TryGet(Language, key, out _) || _table.TryGet(SourceLanguage, key, out _);
        }

        /// <summary>The text of a key.</summary>
        public static string T(string key)
        {
            if (_table.TryGet(Language, key, out var text) || _table.TryGet(SourceLanguage, key, out text)) return text;

            MissingKeys.Add(key);

            return "[" + key + "]";
        }

        /// <summary>The text of a key with <c>{0}</c>, <c>{1}</c>… filled in.</summary>
        public static string F(string key, params object[] args)
        {
            var format = T(key);
            try
            {
                return string.Format(CultureInfo.InvariantCulture, format, args);
            }
            catch (FormatException)
            {
                return format;
            }
        }

        /// <summary>
        ///     A count with the noun in the right form: the text of <c>key.one</c>,
        ///     <c>key.few</c> or <c>key.many</c>, with <c>{0}</c> as the number. A
        ///     language without a form falls back to <c>key.many</c>.
        /// </summary>
        public static string Count(string key, long count, params object[] more)
        {
            var form = key + "." + PluralForm(Language, count);
            if (!Has(form)) form = key + ".many";

            var args = new object[more.Length + 1];
            args[0] = count;
            Array.Copy(more, 0, args, 1, more.Length);

            return F(form, args);
        }

        /// <summary>The key part for an enum value: <c>TechId.HeavyStables</c> → <c>heavy_stables</c>.</summary>
        public static string KeyOf(Enum value)
        {
            var name = value.ToString();
            var key = new System.Text.StringBuilder(name.Length + 4);
            for (var i = 0; i < name.Length; i++)
            {
                var c = name[i];
                if (char.IsUpper(c))
                {
                    if (i > 0) key.Append('_');
                    key.Append(char.ToLowerInvariant(c));
                }
                else
                {
                    key.Append(c);
                }
            }

            return key.ToString();
        }

        /// <summary>The lines of a multi-line text, one per bullet.</summary>
        public static string[] Lines(string key)
        {
            return T(key).Split('\n');
        }

        /// <summary>
        ///     <c>one</c>, <c>few</c> or <c>many</c>. Russian: 1, 21, 31 → one; 2–4, 22–24 → few;
        ///     the rest → many. English and the default: 1 → one, the rest → many.
        /// </summary>
        public static string PluralForm(string language, long count)
        {
            var n = Math.Abs(count);
            switch (language)
            {
                case "ru":
                case "uk":
                case "be":
                    if (n % 10 == 1 && n % 100 != 11) return "one";
                    if (n % 10 >= 2 && n % 10 <= 4 && (n % 100 < 12 || n % 100 > 14)) return "few";

                    return "many";
                default:
                    return n == 1 ? "one" : "many";
            }
        }
    }
}
