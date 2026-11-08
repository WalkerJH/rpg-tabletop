import { ClientWebsocketManager } from "@repo/network";
import { sceneCommands } from "@repo/scene";
import { type RefObject, useEffect, useRef } from "react";
import { webConnection } from "../webConnection";

/**
 * Mount and unmount the tabletop scene into the `containerRef` element.
 *
 * The scene does not own its network connection: one is created here, shared
 * via `webConnection` so non-scene consumers can hook into it, and torn down
 * when the scene unmounts.
 */
export const useSceneLifecycle = (
  containerRef: RefObject<HTMLDivElement>,
): void => {
  const sceneLifecycle = useRef<Promise<void>>(Promise.resolve());

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    let cancelled = false;
    let connection: ClientWebsocketManager | null = null;

    sceneLifecycle.current = sceneLifecycle.current
      .then(async () => {
        if (cancelled) return;
        connection = new ClientWebsocketManager();
        connection.connect();
        webConnection.set(connection);
        await sceneCommands.initScene(container, { connection });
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
          connection?.cleanUp();
          if (webConnection.get() === connection) {
            webConnection.set(null);
          }
        });
    };
  }, [containerRef]);
};
