import { type SceneEvents, sceneEvents } from "@repo/scene";
import { useCallback, useSyncExternalStore } from "react";

/**
 * Subscribe React to a piece of scene data. The scene is the source of truth:
 * the current value is read from `getSnapshot` (so initialization order never
 * matters and no initial event can be missed), and updates arrive via the
 * corresponding scene event.
 *
 * `getSnapshot` must return the same object reference between changes; scene
 * snapshot getters do, so their data can be returned directly.
 */
export const useSceneData = <K extends keyof SceneEvents>(
  event: K,
  getSnapshot: () => SceneEvents[K],
): SceneEvents[K] => {
  const subscribe = useCallback(
    (onStoreChange: () => void) => sceneEvents.on(event, onStoreChange),
    [event],
  );

  return useSyncExternalStore(subscribe, getSnapshot);
};
