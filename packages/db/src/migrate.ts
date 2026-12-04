import { promises as fs } from "node:fs";
import path from "node:path";
import { FileMigrationProvider, Migrator } from "kysely";
import { createDb } from "./index.js";

const db = createDb();
const migrationFolder = path.join(import.meta.dirname, "..", "migrations");

const migrator = new Migrator({
  db,
  provider: new FileMigrationProvider({
    fs,
    path,
    migrationFolder,
  }),
});

const { error, results } = await migrator.migrateToLatest();

results?.forEach((result) => {
  if (result.status === "Success") {
    console.log(
      `migration "${result.migrationName}" was executed successfully`,
    );
  } else {
    console.error(`failed to execute migration "${result.migrationName}"`);
  }
});

if (error) {
  console.error("failed to migrate");
  console.error(error);
  process.exit(1);
}

await db.destroy();
