import { cleanUpScene, initScene } from "@repo/scene";
import { useEffect, useRef } from "react";

export const TabletopScene = () => {
  const sceneContainerRef = useRef<HTMLDivElement>(null);

  const sceneLifecycle = useRef<Promise<void>>(Promise.resolve());

  useEffect(() => {
    const container = sceneContainerRef.current;
    if (!container) return;

    let cancelled = false;

    sceneLifecycle.current = sceneLifecycle.current
      .then(async () => {
        if (cancelled) return;
        await initScene(container);
      })
      .catch((error) => {
        console.error("Failed to initialize the tabletop scene", error);
      });

    return () => {
      cancelled = true;
      sceneLifecycle.current = sceneLifecycle.current
        .then(() => {
          cleanUpScene();
        })
        .catch((error) => {
          console.error("Failed to clean up the tabletop scene", error);
        });
    };
  }, []);

  return (
    <div style={{ height: "100vh", width: "100vw" }}>
      <div ref={sceneContainerRef} style={{ height: "100%", width: "100%" }} />
    </div>
  );
};
