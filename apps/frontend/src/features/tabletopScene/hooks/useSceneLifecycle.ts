import type { ClientWebsocketManager } from "@repo/network";
import { sceneCommands } from "@repo/scene";
import type { ClientSceneEvent, ServerSceneEvent } from "@repo/sharedTypes";
import { type RefObject, useEffect, useRef } from "react";

/**
 * Mount and unmount the tabletop scene into the `containerRef` element.
 *
 * Manages the `websocketManager` lifecycle alongside the scene lifecycle.
 */
export const useSceneLifecycle = (
  containerRef: RefObject<HTMLDivElement>,
  websocketManagerRef: RefObject<
    ClientWebsocketManager<ServerSceneEvent, ClientSceneEvent>
  >,
): void => {
  const sceneLifecycle = useRef<Promise<void>>(Promise.resolve());

  useEffect(() => {
    const container = containerRef.current;
    const websocketManager = websocketManagerRef.current;
    if (!container || !websocketManager) return;

    let cancelled = false;

    sceneLifecycle.current = sceneLifecycle.current
      .then(async () => {
        if (cancelled) return;
        websocketManager.connect();
        await sceneCommands.initScene(container, {
          connection: websocketManager,
        });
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
        })
        .finally(() => {
          websocketManager.cleanUp();
        });
    };
  }, [containerRef, websocketManagerRef]);
};
