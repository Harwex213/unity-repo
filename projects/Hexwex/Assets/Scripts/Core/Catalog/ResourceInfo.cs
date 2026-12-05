using Hexwex.Core.Model;

namespace Hexwex.Core.Catalog
{
    public sealed class ResourceInfo
    {
        /// <summary>What the resource is spent on, shown in the resources panel tooltip.</summary>
        public readonly string Feeds;

        /// <summary>The icon's file name in the prototype's <c>assets/icons</c>, without the extension.</summary>
        public readonly string Icon;

        public readonly ResourceId Id;
        public readonly ResourceKind Kind;
        public readonly string Label;

        public ResourceInfo(ResourceId id, string icon, string label, ResourceKind kind, string feeds)
        {
            Id = id;
            Icon = icon;
            Label = label;
            Kind = kind;
            Feeds = feeds;
        }
    }
}