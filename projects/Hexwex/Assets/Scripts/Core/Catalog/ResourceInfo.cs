using Hexwex.Core.Localization;
using Hexwex.Core.Model;

namespace Hexwex.Core.Catalog
{
    /// <summary>A resource. Its texts are in the <c>resource</c> table under <c>resource.&lt;icon&gt;.*</c>.</summary>
    public sealed class ResourceInfo
    {
        /// <summary>The icon's file name in the prototype's <c>assets/icons</c>, without the extension. It also keys the texts.</summary>
        public readonly string Icon;

        public readonly ResourceId Id;
        public readonly ResourceKind Kind;

        public ResourceInfo(ResourceId id, string icon, ResourceKind kind)
        {
            Id = id;
            Icon = icon;
            Kind = kind;
        }

        public string Label => Loc.T("resource." + Icon + ".name");

        /// <summary>What the resource is spent on, shown in the resources panel tooltip.</summary>
        public string Feeds => Loc.T("resource." + Icon + ".feeds");
    }
}
