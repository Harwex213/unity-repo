namespace Hexwex.Core.Battle.Sim
{
    public enum SimEventType
    {
        Hit,
        Death,
        Ferry,
        Razed,
        Cleared,
        Attached,
        Lost,

        /// <summary>The player's island sailed into the fog and is out of sight.</summary>
        Hid,

        /// <summary>The player's island came back out of the fog.</summary>
        Showed,

        /// <summary>A hex was destroyed.</summary>
        Crumble,

        /// <summary>A tripwire went off under a monster.</summary>
        Tripped
    }
}