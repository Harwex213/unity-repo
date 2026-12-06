using System;
using System.Collections.Generic;
using System.Text;

namespace Hexwex.Core.Localization
{
    /// <summary>
    ///     The game's text in every language: key → language → text.
    ///
    ///     The tables are CSV files with a header row <c>key,ru,en,…</c> and one row per
    ///     string. A cell is quoted when it holds a comma, a quote or a line break, and a
    ///     quote inside it is doubled, as a spreadsheet saves it. An empty cell means "not
    ///     translated yet". A row whose key starts with <c>#</c> is a comment.
    /// </summary>
    public sealed class StringTable
    {
        private readonly Dictionary<string, Dictionary<string, string>> _byLanguage =
            new Dictionary<string, Dictionary<string, string>>();

        private readonly List<string> _languages = new List<string>();

        /// <summary>Every language a table has a column for, in the order the columns first appear, even if still empty.</summary>
        public IReadOnlyList<string> Languages => _languages;

        /// <summary>The keys of one language that have a text.</summary>
        public IEnumerable<string> KeysOf(string language)
        {
            return _byLanguage.TryGetValue(language, out var texts) ? texts.Keys : (IEnumerable<string>)new string[0];
        }

        public bool TryGet(string language, string key, out string text)
        {
            text = null;

            return _byLanguage.TryGetValue(language, out var texts) && texts.TryGetValue(key, out text);
        }

        /// <summary>Adds one CSV file. A key that is already there is an error: two files must not fight over it.</summary>
        public void AddCsv(string csv, string source)
        {
            var rows = ParseCsv(csv);
            if (rows.Count == 0) return;

            var header = rows[0];
            if (header.Count < 2 || header[0].Trim() != "key")
                throw new FormatException(source + ": the first row must be \"key,<language>,…\".");

            for (var column = 1; column < header.Count; column++)
            {
                var declared = header[column].Trim();
                if (declared.Length > 0 && !_languages.Contains(declared)) _languages.Add(declared);
            }

            for (var row = 1; row < rows.Count; row++)
            {
                var cells = rows[row];
                var key = cells[0].Trim();
                if (key.Length == 0 || key.StartsWith("#", StringComparison.Ordinal)) continue;

                for (var column = 1; column < header.Count && column < cells.Count; column++)
                {
                    if (cells[column].Length == 0) continue;

                    var language = header[column].Trim();
                    if (!_byLanguage.TryGetValue(language, out var texts))
                    {
                        texts = new Dictionary<string, string>();
                        _byLanguage[language] = texts;
                    }

                    if (texts.ContainsKey(key))
                        throw new FormatException(source + ": the key \"" + key + "\" is defined twice for " + language + ".");

                    texts[key] = cells[column];
                }
            }
        }

        /// <summary>RFC 4180 CSV: rows of cells, quoted cells may hold commas, quotes and line breaks.</summary>
        public static List<List<string>> ParseCsv(string csv)
        {
            var rows = new List<List<string>>();
            var row = new List<string>();
            var cell = new StringBuilder();
            var quoted = false;
            var i = 0;
            // A byte order mark is not part of the first key.
            if (csv.Length > 0 && csv[0] == '﻿') i = 1;

            for (; i < csv.Length; i++)
            {
                var c = csv[i];
                if (quoted)
                {
                    if (c == '"')
                    {
                        if (i + 1 < csv.Length && csv[i + 1] == '"')
                        {
                            cell.Append('"');
                            i++;
                        }
                        else
                        {
                            quoted = false;
                        }
                    }
                    else if (c != '\r')
                    {
                        cell.Append(c);
                    }

                    continue;
                }

                switch (c)
                {
                    case '"':
                        quoted = true;
                        break;
                    case ',':
                        row.Add(cell.ToString());
                        cell.Clear();
                        break;
                    case '\r':
                        break;
                    case '\n':
                        row.Add(cell.ToString());
                        cell.Clear();
                        rows.Add(row);
                        row = new List<string>();
                        break;
                    default:
                        cell.Append(c);
                        break;
                }
            }

            if (cell.Length > 0 || row.Count > 0)
            {
                row.Add(cell.ToString());
                rows.Add(row);
            }

            return rows;
        }
    }
}
