using System.Linq;
using Hexwex.Core.Battle;
using Hexwex.Core.Common;
using Hexwex.Core.Island.Forge;
using Hexwex.View.Island;
using UnityEngine;

namespace Hexwex.Dev.Tools
{
    /// <summary>
    ///     Stands the garrison and the structures of an enemy island on its preview.
    ///     The monsters are the battle's own models. The places they stand in are only
    ///     for show: the battle places a garrison itself.
    /// </summary>
    public static class EnemyPreview
    {
        /// <summary>A plate anchor hangs this high over the ground of its hex.</summary>
        private const float AnchorHeight = 1f;

        private const float FlyHeight = 0.9f;

        /// <summary>Monsters are drawn bigger than in battle: a set is looked at from farther away.</summary>
        private const float MonsterScale = 1.6f;

        private static readonly Color EggColor = new(0.72f, 0.82f, 0.42f);
        private static readonly Color NestColor = new(0.3f, 0.2f, 0.24f);
        private static readonly Color TowerColor = new(0.26f, 0.23f, 0.31f);
        private static readonly Color FireColor = new(0.7f, 0.95f, 0.35f);

        public static void Dress(ForgedIsland island, IslandView view, Material material)
        {
            foreach (var structure in island.Structures)
            {
                var place = Clear(view, structure.HexId, structure.Kind.ToString());
                if (place == null) continue;

                if (structure.Kind == EnemyStructureKind.Nest) Nest(place, material);
                else Tower(place, material);
            }

            var free = island.Hexes.Select(hex => hex.Id)
                .Except(island.Structures.Select(structure => structure.HexId))
                .Except(island.Hexes.Where(hex => hex.Building.HasValue).Select(hex => hex.Id)).ToList();
            if (free.Count == 0) free = island.Hexes.Select(hex => hex.Id).ToList();

            // Everyone gets a hex of their own while there are enough.
            var rng = Rng.FromText(island.Seed + ":preview");
            var hexes = free.Select(id => (id, order: rng.Next())).OrderBy(pair => pair.order).Select(pair => pair.id)
                .ToList();
            for (var index = 0; index < island.Garrison.Count; index += 1)
            {
                var place = Clear(view, hexes[index % hexes.Count], island.Garrison[index]);
                if (place == null) continue;

                var lap = index / hexes.Count;
                if (lap > 0) place.localPosition += Quaternion.Euler(0f, lap * 75f, 0f) * Vector3.forward * 0.45f;

                Monster(place, Units.GetEnemy(island.Garrison[index]), material);
            }
        }

        /// <summary>A holder on the ground of a hex, whose scenery is put away. <c>null</c> when there is no such hex.</summary>
        private static Transform Clear(IslandView view, string hexId, string name)
        {
            if (!view.TryGetPlateAnchor(hexId, out var anchor)) return null;

            // IslandView puts the scenery next to the hex's "Top" and "Root".
            var hex = view.transform.Find("Hex " + hexId);
            foreach (Transform child in hex)
                if (child.name != "Top" && child.name != "Root")
                    child.gameObject.SetActive(false);

            var holder = new GameObject(name).transform;
            holder.SetParent(view.transform, false);
            holder.position = anchor + Vector3.down * AnchorHeight;

            return holder;
        }

        private static void Monster(Transform place, Enemy enemy, Material material)
        {
            // A model's front is its +z, and the camera looks from -z.
            place.localRotation = Quaternion.Euler(0f, 180f, 0f);
            place.localScale = Vector3.one * MonsterScale;
            var height = enemy.Flying ? Vector3.up * FlyHeight : Vector3.zero;
            var prefab = Resources.Load<GameObject>("Units/" + enemy.Key);
            if (prefab != null)
                Object.Instantiate(prefab, place, false).transform.localPosition += height;
            else
                Props.Part(place, Props.Sphere, material, height + Vector3.up * 0.3f, Vector3.one * 0.5f, Color.red);
        }

        private static void Nest(Transform place, Material material)
        {
            Props.Part(place, Props.Sphere, material, Vector3.zero, new Vector3(1.25f, 0.5f, 1.25f), NestColor);
            for (var index = 0; index < 9; index += 1)
            {
                var turn = Quaternion.Euler(0f, index * 40f, 0f);
                var twig = Props.Part(place, Props.Cube, material, turn * new Vector3(0f, 0.24f, 0.5f),
                    new Vector3(0.07f, 0.07f, 0.55f), NestColor * (index % 2 == 0 ? 0.7f : 1.25f));
                twig.localRotation = turn * Quaternion.Euler(-35f, 60f, 0f);
            }

            for (var index = 0; index < 3; index += 1)
                Props.Part(place, Props.Sphere, material,
                    Quaternion.Euler(0f, index * 120f, 0f) * new Vector3(0f, 0.33f, 0.18f),
                    new Vector3(0.24f, 0.34f, 0.24f), EggColor);
        }

        private static void Tower(Transform place, Material material)
        {
            Props.Part(place, Props.Cylinder, material, Vector3.up * 0.1f, new Vector3(0.85f, 0.1f, 0.85f),
                TowerColor * 0.7f);
            Props.Part(place, Props.Cylinder, material, Vector3.up * 0.75f, new Vector3(0.52f, 0.65f, 0.52f),
                TowerColor);
            Props.Part(place, Props.Cylinder, material, Vector3.up * 1.45f, new Vector3(0.74f, 0.08f, 0.74f),
                TowerColor * 1.3f);
            for (var index = 0; index < 5; index += 1)
            {
                var turn = Quaternion.Euler(0f, index * 72f, 0f);
                var spike = Props.Part(place, Props.Cube, material, turn * new Vector3(0f, 1.65f, 0.31f),
                    new Vector3(0.1f, 0.36f, 0.1f), TowerColor * 0.8f);
                spike.localRotation = turn * Quaternion.Euler(14f, 0f, 0f);
            }

            Props.Part(place, Props.Sphere, material, Vector3.up * 1.68f, Vector3.one * 0.3f, FireColor);
        }
    }
}
