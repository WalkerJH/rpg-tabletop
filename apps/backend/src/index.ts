import { createServer } from "node:http";

const server = createServer((request, response) => {
  if (request.url === "/health") {
    response.writeHead(200, { "content-type": "text/plain" });
    response.end("OK");
    return;
  }

  response.writeHead(404, { "content-type": "text/plain" });
  response.end("Not found");
});

console.log("Backend running");

const webSocket = new WebSocket(`ws://localhost:${process.env.PORT ?? "3000"}`);

webSocket.addEventListener("open", () => {
  const data = { type: "message", content: "Hello from Node.js!" };
  webSocket.send(JSON.stringify(data));
});

webSocket.addEventListener("message", (event) => {
  try {
    const receivedData = JSON.parse(event.data);
    console.log("Received JSON:", receivedData);
  } catch (error) {
    console.error("Error parsing JSON:", error);
    console.log("Received data was:", event.data);
  }
});

console.log("Backend websocket running");
