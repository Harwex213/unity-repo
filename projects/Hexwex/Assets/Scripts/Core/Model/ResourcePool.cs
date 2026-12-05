using System;

namespace Hexwex.Core.Model
{
    public sealed class ResourcePool
    {
        private readonly int[] _amounts = new int[Enum.GetValues(typeof(ResourceId)).Length];

        public int this[ResourceId id]
        {
            get => _amounts[(int)id];
            set => _amounts[(int)id] = value;
        }

        public ResourcePool Clone()
        {
            var copy = new ResourcePool();
            Array.Copy(_amounts, copy._amounts, _amounts.Length);

            return copy;
        }
    }
}