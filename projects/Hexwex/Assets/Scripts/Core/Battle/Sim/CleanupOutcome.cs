namespace Hexwex.Core.Battle.Sim
{
    public enum CleanupOutcome
    {
        Won,
        Lost,
        Retreated,

        /// <summary>A level with no enemy islands is a calm sea.</summary>
        Calm
    }
}