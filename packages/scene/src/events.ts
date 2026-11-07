import { PubSub } from "@repo/utils";
import type { SceneEvents } from "./types.js";

/** Pub/Sub emitter for outgoing scene events. */
export const sceneEvents = new PubSub<SceneEvents>();
