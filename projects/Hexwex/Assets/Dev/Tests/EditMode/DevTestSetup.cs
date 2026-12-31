using Hexwex.Core.Battle;
using Hexwex.Core.Catalog;
using Hexwex.Core.Localization;
using Hexwex.View.Catalog;
using Hexwex.View.Localization;
using NUnit.Framework;

namespace Hexwex.Dev.Tests
{
    /// <summary>The dev tests read the real texts and the real Ostrov config, as the game's tests do.</summary>
    [SetUpFixture]
    public sealed class DevTestSetup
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
