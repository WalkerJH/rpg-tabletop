import pino from "pino";

const transport =
  process.env.LOG_PRETTY === "true"
    ? { target: "pino-pretty", options: { colorize: true } }
    : undefined;

export const logger = pino({
  level: process.env.LOG_LEVEL ?? "info",
  transport,
});
