using System;
using UnityEngine;
using UnityEngine.UIElements;

namespace Hexwex.View.Ui
{
    public partial class Hud
    {
        private void AddCost(VisualElement row, string icon, int amount)
        {
            Icon(icon, "cost-icon", row);
            Text(amount.ToString(), "cost-value", row);
        }

        /// <summary>A full-screen container that lets clicks through to what is under it.</summary>
        private VisualElement Layer(string className)
        {
            var layer = El(className, _root);
            layer.pickingMode = PickingMode.Ignore;

            return layer;
        }

        private static VisualElement El(string classNames, VisualElement parent)
        {
            var element = new VisualElement();
            foreach (var name in classNames.Split(' ')) element.AddToClassList(name);

            parent.Add(element);

            return element;
        }

        private static Label Text(string text, string classNames, VisualElement parent)
        {
            var label = new Label(text);
            foreach (var name in classNames.Split(' ')) label.AddToClassList(name);

            parent.Add(label);

            return label;
        }

        private static Button Btn(string text, string classNames, Action onClick, VisualElement parent)
        {
            var button = new Button(onClick) { text = text };
            foreach (var name in classNames.Split(' ')) button.AddToClassList(name);

            parent.Add(button);

            return button;
        }

        /// <summary>An icon from <c>Resources/Icons</c>, named as in the prototype's <c>assets/icons</c>.</summary>
        private VisualElement Icon(string iconName, string className, VisualElement parent)
        {
            if (!_icons.TryGetValue(iconName, out var texture))
            {
                texture = Resources.Load<Texture2D>("Icons/" + iconName);
                _icons[iconName] = texture;
            }

            var icon = El(className, parent);
            icon.AddToClassList("icon");
            if (texture != null) icon.style.backgroundImage = new StyleBackground(texture);

            return icon;
        }
    }
}