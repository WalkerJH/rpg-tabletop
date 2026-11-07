import { sceneCommands } from "@repo/scene";
import { type RefObject, useEffect, useRef } from "react";

/**
 * Mount and unmount the tabletop scene into the `containerRef` element.
 */
export const useSceneLifecycle = (
  containerRef: RefObject<HTMLDivElement>,
): void => {
  const sceneLifecycle = useRef<Promise<void>>(Promise.resolve());

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    let cancelled = false;

    sceneLifecycle.current = sceneLifecycle.current
      .then(async () => {
        if (cancelled) return;
        await sceneCommands.initScene(container);
      })
      .catch((error) => {
        console.error("Failed to initialize the tabletop scene", error);
      });

    return () => {
      cancelled = true;
      sceneLifecycle.current = sceneLifecycle.current
        .then(() => {
          sceneCommands.cleanUpScene();
        })
        .catch((error) => {
          console.error("Failed to clean up the tabletop scene", error);
        });
    };
  }, [containerRef]);
};
