import { logger } from "./logger.js";
import { SessionManager } from "./sessionManager.js";

new SessionManager();

logger.info("Backend service running");
