using UnityEngine;

namespace Hexwex.View.Battle
{
    /// <summary>
    ///     A badge above a unit: the unit's icon in a pin, drawn over everything.
    ///     It shows when the camera is far and the model itself is too small to read.
    ///     The badge keeps the same size on the screen at any distance and always
    ///     faces the camera.
    /// </summary>
    public sealed class UnitBadge : MonoBehaviour
    {
        // Where the round window of the frame texture sits, in shares of its height.
        private const float WindowCentre = 0.6f;
        private const float IconSize = 0.48f;

        private static Material _material;

        [SerializeField] private Texture2D frame;
        [SerializeField] private Texture2D icon;
        [SerializeField] private Color color = new(0.95f, 0.3f, 0.25f);

        [Tooltip("The camera distance at which the badge starts to show.")]
        [SerializeField] private float showDistance = 12f;

        [Tooltip("The distance over which the badge fades in.")]
        [SerializeField] private float fadeDistance = 3f;

        [Tooltip("The badge height as a share of the screen height.")]
        [SerializeField] private float screenSize = 0.06f;

        private GameObject _badge;
        private SpriteRenderer _frame;
        private SpriteRenderer _icon;
        private float _top;

        private void Start()
        {
            _top = TopOfModel();

            if (_material == null) _material = new Material(Shader.Find("Hexwex/Badge")) { name = "Badge" };

            // Layer 0: the badge must stay off the "Units" layer, or the renderer
            // paints it red behind buildings.
            _badge = new GameObject("Badge") { layer = 0 };
            _badge.transform.SetParent(transform, false);

            _frame = _badge.AddComponent<SpriteRenderer>();
            _frame.sharedMaterial = _material;
            _frame.sortingOrder = 0;
            if (frame != null)
                _frame.sprite = Sprite.Create(frame, new Rect(0, 0, frame.width, frame.height), new Vector2(0.5f, 0f),
                    frame.height);

            var iconObject = new GameObject("Icon") { layer = 0 };
            iconObject.transform.SetParent(_badge.transform, false);
            iconObject.transform.localPosition = new Vector3(0f, WindowCentre, 0f);
            _icon = iconObject.AddComponent<SpriteRenderer>();
            _icon.sharedMaterial = _material;
            _icon.sortingOrder = 1;
            if (icon != null)
                _icon.sprite = Sprite.Create(icon, new Rect(0, 0, icon.width, icon.height), new Vector2(0.5f, 0.5f),
                    icon.height / IconSize);

            _badge.SetActive(false);
        }

        private void LateUpdate()
        {
            var camera = Camera.main;
            if (camera == null || _badge == null) return;

            var view = camera.transform;
            var distance = Vector3.Distance(view.position, transform.position);
            var alpha = Mathf.Clamp01((distance - showDistance) / Mathf.Max(fadeDistance, 0.01f));
            _badge.SetActive(alpha > 0f);
            if (alpha <= 0f) return;

            _frame.color = new Color(color.r, color.g, color.b, color.a * alpha);
            _icon.color = new Color(1f, 1f, 1f, alpha);

            // The world height that covers screenSize of the screen at this distance.
            var size = 2f * distance * Mathf.Tan(camera.fieldOfView * 0.5f * Mathf.Deg2Rad) * screenSize;
            var parentScale = Mathf.Max(transform.lossyScale.y, 0.0001f);
            _badge.transform.localScale = Vector3.one * (size / parentScale);
            _badge.transform.SetPositionAndRotation(transform.position + Vector3.up * (_top + size * 0.1f),
                view.rotation);
        }

        /// <summary>How high the model reaches above the unit's origin.</summary>
        private float TopOfModel()
        {
            var top = 0f;
            foreach (var renderer in GetComponentsInChildren<Renderer>())
                top = Mathf.Max(top, renderer.bounds.max.y - transform.position.y);

            return top;
        }
    }
}
