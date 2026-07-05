import { createServer } from "node:http";

export const createHttpServer = () => {
  const server = createServer((request, response) => {
    if (request.url === "/health") {
      response.writeHead(200, { "content-type": "text/plain" });
      response.end("OK");
      return;
    }

    response.writeHead(404, { "content-type": "text/plain" });
    response.end("Not found");
  }).listen(8080, "127.0.0.1");

  console.log("HTTP Server running");

  return server;
};
