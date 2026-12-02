namespace Hexwex.View.Island
{
    public enum HexMark
    {
        None,
        Hovered,
        Selected,

        /// <summary>The armed building can go here.</summary>
        Allowed,

        /// <summary>The hex the soil cleansing will destroy.</summary>
        Sacrifice
    }
}