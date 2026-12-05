import { Kysely, PostgresDialect } from "kysely";
import { Pool } from "pg";
import type { Database } from "./schema.js";

export * from './schema.js';

export function createDb(
  databaseUrl: string | undefined = process.env.DATABASE_URL,
): Kysely<Database> {
  if (!databaseUrl) {
    throw new Error(
      "Failed to initialize database due to missing database URL.",
    );
  }

  const needsSsl = databaseUrl.includes('sslmode=');

  return new Kysely<Database>({
    dialect: new PostgresDialect({
      pool: new Pool({ connectionString: databaseUrl, ssl: needsSsl }),
    }),
  });
}
