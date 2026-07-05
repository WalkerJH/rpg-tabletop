import { cleanUpScene, initScene } from "@repo/scene";
import { onCleanup, onMount } from "solid-js";

export const TabletopScene = () => {
  let sceneContainer!: HTMLDivElement;

  onMount(async () => {
    await initScene(sceneContainer);
  });

  onCleanup(() => {
    cleanUpScene();
  });

  return (
    <div style={{ height: "100vh", width: "100vw" }}>
      <div style={{ height: "100%", width: "100%" }} ref={sceneContainer}></div>
    </div>
  );
};
