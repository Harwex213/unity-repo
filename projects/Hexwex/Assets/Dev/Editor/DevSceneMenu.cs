using System.IO;
using Hexwex.Dev;
using Hexwex.View.Cameras;
using UnityEditor;
using UnityEditor.SceneManagement;
using UnityEngine;

namespace Hexwex.Dev.EditorTools
{
    /// <summary>
    /// "Hexwex → Dev → New Dev Scene…": a sandbox scene in <c>Assets/Dev/Scenes</c>,
    /// with a camera on the game's orbit rig and the island scene's sun, ready for
    /// a component from <c>Hexwex.Dev</c> to drive it. It is never added to the
    /// build list.
    /// </summary>
    public static class DevSceneMenu
    {
        public const string SceneFolder = "Assets/Dev/Scenes";

        [MenuItem("Hexwex/Dev/New Dev Scene...")]
        public static void Create()
        {
            if (!EditorSceneManager.SaveCurrentModifiedScenesIfUserWantsTo())
            {
                return;
            }

            Directory.CreateDirectory(SceneFolder);
            string path = EditorUtility.SaveFilePanelInProject("New dev scene", "Sandbox", "unity", "A dev scene lives in " + SceneFolder + ".", SceneFolder);
            if (string.IsNullOrEmpty(path))
            {
                return;
            }

            if (!path.StartsWith(SceneFolder + "/"))
            {
                EditorUtility.DisplayDialog("New dev scene", "A dev scene goes in " + SceneFolder + ", so it stays out of release builds.", "OK");

                return;
            }

            CreateAt(path);
        }

        /// <summary>Creates the scene at the path and opens it.</summary>
        public static void CreateAt(string path)
        {
            UnityEngine.SceneManagement.Scene scene = EditorSceneManager.NewScene(NewSceneSetup.EmptyScene, NewSceneMode.Single);

            GameObject view = new GameObject("Main Camera") { tag = "MainCamera" };
            Camera camera = view.AddComponent<Camera>();
            camera.clearFlags = CameraClearFlags.SolidColor;
            // The island scene's sky.
            camera.backgroundColor = new Color(0.47f, 0.66f, 0.86f);
            camera.farClipPlane = 1000f;
            view.AddComponent<AudioListener>();
            view.AddComponent<CameraRig>();

            GameObject sun = new GameObject("Sun");
            Light light = sun.AddComponent<Light>();
            light.type = LightType.Directional;
            light.intensity = 1.3f;
            light.shadows = LightShadows.Soft;
            sun.transform.rotation = new Quaternion(0.38791165f, -0.27470842f, 0.12230807f, 0.8712638f);

            new GameObject("Dev").AddComponent<DevSceneNote>();

            EditorSceneManager.SaveScene(scene, path);
            Debug.Log("Hexwex: new dev scene " + path + ". Put its scripts in Assets/Dev/Scripts.");
        }
    }
}
