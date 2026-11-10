import { createHttpServer } from "./createHttpServer.js";
import { logger } from "./logger.js";

createHttpServer();

logger.info("Backend service running");
