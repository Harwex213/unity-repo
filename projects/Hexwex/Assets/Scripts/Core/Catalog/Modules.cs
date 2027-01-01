using System;
using System.Collections.Generic;
using Hexwex.Core.Model;

namespace Hexwex.Core.Catalog
{
    /// <summary>
    ///     Every module of the game. The code holds only the ids: the numbers come from the
    ///     config, and until one is installed every module is a mock.
    /// </summary>
    public static class Modules
    {
        private static BuildingModule[] _all = CreateEmpty();

        /// <summary>The order is the order of <see cref="ModuleId" />.</summary>
        public static IReadOnlyList<BuildingModule> All => _all;

        public static int SlotsPerBuilding { get; private set; }

        /// <summary>How eagerly the mad build their module. See <see cref="Hexwex.Core.Island.ModuleRules.WildChance" />.</summary>
        public static double WildChance { get; private set; }

        /// <summary>Power it costs to break up a module of the mad.</summary>
        public static int DisperseCost { get; private set; }

        /// <summary>What the installed config could not use.</summary>
        public static IReadOnlyList<string> Warnings { get; private set; } = Array.Empty<string>();

        public static BuildingModule Get(ModuleId id)
        {
            return _all[(int)id];
        }

        /// <summary>Lays a config over the modules. A <c>null</c> config leaves only mocks and no slots.</summary>
        public static void Install(ModuleConfig config)
        {
            _all = CreateEmpty();
            SlotsPerBuilding = config?.SlotsPerBuilding ?? 0;
            WildChance = config?.WildChance ?? 0;
            DisperseCost = config?.DisperseCost ?? 0;
            Warnings = config != null ? config.Warnings : Array.Empty<string>();
            if (config == null) return;

            foreach (var module in config.Modules) _all[(int)module.Id] = module;
        }

        private static BuildingModule[] CreateEmpty()
        {
            var ids = (ModuleId[])Enum.GetValues(typeof(ModuleId));

            return Array.ConvertAll(ids, id => new BuildingModule(id));
        }
    }
}
