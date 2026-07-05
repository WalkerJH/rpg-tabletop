import { createServer } from "node:http";

export const createHttpServer = () => {
  createServer((request, response) => {
    if (request.url === "/health") {
      response.writeHead(200, { "content-type": "text/plain" });
      response.end("OK");
      return;
    }

    response.writeHead(404, { "content-type": "text/plain" });
    response.end("Not found");
  }).listen();

  console.log(`HTTP Server running`);
};
