using Hexwex.Core.Battle;
using Hexwex.Core.Catalog;
using Hexwex.Core.Localization;
using Hexwex.View.Catalog;
using Hexwex.View.Localization;
using NUnit.Framework;

namespace Hexwex.Core.Tests
{
    /// <summary>Every test of the namespace reads the real tables, in the source language, and the real Ostrov config.</summary>
    [SetUpFixture]
    public sealed class LocTestSetup
    {
        [OneTimeSetUp]
        public void LoadTables()
        {
            Loc.Install(LocBoot.ReadTables(), Loc.SourceLanguage);
            Buildings.Install(BuildingConfigBoot.Read());
            Units.Install(BuildingConfigBoot.ReadUnits());
            Modules.Install(BuildingConfigBoot.ReadModules());
        }
    }
}
