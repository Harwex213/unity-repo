using UnityEngine;
using UnityEngine.UIElements;

namespace Hexwex.View.Ui
{
    /// <summary>A pointy-top hex in the colours of a biome, the ground under a building's icon.</summary>
    public sealed class HexEmblem : VisualElement
    {
        private readonly Color _edge;
        private readonly Color _fill;

        public HexEmblem(Color fill, Color edge)
        {
            _fill = fill;
            _edge = edge;
            generateVisualContent += Draw;
        }

        private void Draw(MeshGenerationContext context)
        {
            var painter = context.painter2D;
            var center = contentRect.center;
            var radius = Mathf.Min(contentRect.width, contentRect.height) * 0.5f - 2f;

            painter.fillColor = _fill;
            painter.strokeColor = _edge;
            painter.lineWidth = 3f;
            painter.lineJoin = LineJoin.Round;
            painter.BeginPath();
            for (var index = 0; index < 6; index += 1)
            {
                var angle = (index * 60f - 90f) * Mathf.Deg2Rad;
                var point = center + new Vector2(Mathf.Cos(angle), Mathf.Sin(angle)) * radius;
                if (index == 0) painter.MoveTo(point);
                else painter.LineTo(point);
            }

            painter.ClosePath();
            painter.Fill();
            painter.Stroke();
        }
    }
}
