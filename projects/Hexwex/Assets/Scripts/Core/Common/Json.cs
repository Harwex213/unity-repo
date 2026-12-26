using System;
using System.Collections.Generic;
using System.Globalization;
using System.Text;

namespace Hexwex.Core.Common
{
    /// <summary>
    ///     A small JSON reader for the Core, which has no engine and no JSON library. A
    ///     value becomes <see cref="Dictionary{TKey,TValue}" /> of string to object,
    ///     <see cref="List{T}" /> of object, <see cref="string" />, <see cref="double" />,
    ///     <see cref="bool" /> or <c>null</c>.
    /// </summary>
    public static class Json
    {
        public static object Parse(string text)
        {
            var reader = new Reader(text);
            reader.SkipSpace();
            var value = reader.Value();
            reader.SkipSpace();
            if (!reader.AtEnd) throw reader.Error("text after the value");

            return value;
        }

        private sealed class Reader
        {
            private readonly string _text;
            private int _at;

            public Reader(string text)
            {
                _text = text ?? throw new ArgumentNullException(nameof(text));
                // A byte order mark is not part of the value.
                if (_text.Length > 0 && _text[0] == '﻿') _at = 1;
            }

            public bool AtEnd => _at >= _text.Length;

            public FormatException Error(string what)
            {
                return new FormatException("JSON: " + what + " at " + _at + ".");
            }

            public void SkipSpace()
            {
                while (!AtEnd && char.IsWhiteSpace(_text[_at])) _at++;
            }

            public object Value()
            {
                if (AtEnd) throw Error("unexpected end");

                var c = _text[_at];
                switch (c)
                {
                    case '{': return Object();
                    case '[': return Array();
                    case '"': return String();
                    case 't': return Word("true", true);
                    case 'f': return Word("false", false);
                    case 'n': return Word("null", null);
                    default:
                        if (c == '-' || char.IsDigit(c)) return Number();
                        throw Error("unexpected '" + c + "'");
                }
            }

            private object Word(string word, object value)
            {
                if (string.CompareOrdinal(_text, _at, word, 0, word.Length) != 0) throw Error("expected " + word);

                _at += word.Length;

                return value;
            }

            private Dictionary<string, object> Object()
            {
                var result = new Dictionary<string, object>();
                _at++;
                SkipSpace();
                if (Peek('}')) return result;

                while (true)
                {
                    SkipSpace();
                    if (AtEnd || _text[_at] != '"') throw Error("expected a key");

                    var key = String();
                    SkipSpace();
                    Expect(':');
                    SkipSpace();
                    result[key] = Value();
                    SkipSpace();
                    if (Peek('}')) return result;

                    Expect(',');
                }
            }

            private List<object> Array()
            {
                var result = new List<object>();
                _at++;
                SkipSpace();
                if (Peek(']')) return result;

                while (true)
                {
                    SkipSpace();
                    result.Add(Value());
                    SkipSpace();
                    if (Peek(']')) return result;

                    Expect(',');
                }
            }

            private string String()
            {
                _at++;
                var builder = new StringBuilder();
                while (true)
                {
                    if (AtEnd) throw Error("unterminated string");

                    var c = _text[_at++];
                    if (c == '"') return builder.ToString();
                    if (c != '\\')
                    {
                        builder.Append(c);
                        continue;
                    }

                    if (AtEnd) throw Error("unterminated escape");

                    var escaped = _text[_at++];
                    switch (escaped)
                    {
                        case '"':
                        case '\\':
                        case '/':
                            builder.Append(escaped);
                            break;
                        case 'b': builder.Append('\b'); break;
                        case 'f': builder.Append('\f'); break;
                        case 'n': builder.Append('\n'); break;
                        case 'r': builder.Append('\r'); break;
                        case 't': builder.Append('\t'); break;
                        case 'u':
                            if (_at + 4 > _text.Length) throw Error("short \\u escape");
                            builder.Append((char)int.Parse(_text.Substring(_at, 4), NumberStyles.HexNumber,
                                CultureInfo.InvariantCulture));
                            _at += 4;
                            break;
                        default: throw Error("unknown escape \\" + escaped);
                    }
                }
            }

            private double Number()
            {
                var start = _at;
                while (!AtEnd && "+-0123456789.eE".IndexOf(_text[_at]) >= 0) _at++;

                if (!double.TryParse(_text.Substring(start, _at - start), NumberStyles.Float,
                        CultureInfo.InvariantCulture, out var number))
                    throw Error("bad number");

                return number;
            }

            private bool Peek(char c)
            {
                if (AtEnd || _text[_at] != c) return false;

                _at++;

                return true;
            }

            private void Expect(char c)
            {
                if (!Peek(c)) throw Error("expected '" + c + "'");
            }
        }
    }
}
