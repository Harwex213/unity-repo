using Hexwex.Core.Localization;
using Hexwex.View.Localization;
using NUnit.Framework;

namespace Hexwex.Core.Tests
{
    /// <summary>Every test of the namespace reads the real tables, in the source language.</summary>
    [SetUpFixture]
    public sealed class LocTestSetup
    {
        [OneTimeSetUp]
        public void LoadTables()
        {
            Loc.Install(LocBoot.ReadTables(), Loc.SourceLanguage);
        }
    }
}
