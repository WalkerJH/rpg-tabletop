import type { Database } from "@repo/db";
import type { Hono } from "hono";
import type { Kysely } from "kysely";
import type { Logger } from "pino";

type CreatePayload = {
  email?: string;
  username?: string;
  password?: string;
  confirmPassword?: string;
};

type LoginPayload = {
  email?: string;
  password?: string;
};

export const createAuthApi = (
  app: Hono,
  db: Kysely<Database>,
  logger: Logger,
) => {
  app.post("/api/auth/create", async (c) => {
    const body: CreatePayload = await c.req.json().catch(() => ({}));
    logger.info(
      { email: body.email, username: body.username },
      "Account creation requested",
    );
    return c.json({ success: true });
  });

  app.post("/api/auth/login", async (c) => {
    const body: LoginPayload = await c.req.json().catch(() => ({}));
    logger.info({ email: body.email }, "Login requested");
    return c.json({ success: true });
  });
};
