import { createServer } from "node:http";
import { logger } from "./logger.js";

export const createHttpServer = () => {
  const server = createServer((request, response) => {
    const start = Date.now();

    response.on("finish", () => {
      logger.info(
        {
          method: request.method,
          url: request.url,
          statusCode: response.statusCode,
          durationMs: Date.now() - start,
        },
        "HTTP request handled",
      );
    });

    if (request.url === "/health") {
      response.writeHead(200, { "content-type": "text/plain" });
      response.end("OK");
      return;
    }

    response.writeHead(404, { "content-type": "text/plain" });
    response.end("Not found");
  }).listen(8080, "127.0.0.1");

  logger.info({ port: 8080, host: "127.0.0.1" }, "HTTP server running");

  return server;
};
