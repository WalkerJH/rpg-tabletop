import type { ServerSceneState } from "@repo/sharedTypes";
import type { Generated } from "kysely";

/**
 * Database schema. Must be kept up-to-date with `migrations/`.
 */
export type Database = {
  users: UsersTable;
  scenes: ScenesTable;
  scene_folders: SceneFoldersTable;
};

export type UsersTable = {
  id: Generated<string>;
  /** Main user identifier in the system. */
  email: string;
  /** User name displayed in the virtual tabletop. */
  screenName: string;
  /** Argon2id hash produced by the backend. */
  passwordHash: string;
  createdAt: Generated<Date>;
};

export type ScenesTable = {
  id: Generated<string>;
  userId: string;
  name: string;
  description: string | null;
  /** `null` means the scene sits at the user's root folder. */
  folderId: string | null;
  /** Full scene state document as JSON. */
  data: Generated<ServerSceneState>;
  createdAt: Generated<Date>;
};

export type SceneFoldersTable = {
  id: Generated<string>;
  ownerUserId: string;
  name: string;
  description: string | null;
  /** `null` means the folder sits at the user's root folder. */
  parentFolderId: string | null;
  createdAt: Generated<Date>;
};
