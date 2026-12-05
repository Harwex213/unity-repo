namespace Hexwex.Core.Model
{
    public readonly struct BuildCost
    {
        public readonly int Stone;
        public readonly int Wood;
        public readonly int Hammers;

        public BuildCost(int stone, int wood, int hammers)
        {
            Stone = stone;
            Wood = wood;
            Hammers = hammers;
        }
    }
}