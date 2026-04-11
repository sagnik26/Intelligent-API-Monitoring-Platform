import winston from "winston";
import config from "./index.js";

/**
 * Winston logger configuration
 * Provides logging!
 */
const logger = winston.createLogger({
  level: config.node_env === "production" ? "info" : "debug",
  format: winston.format.combine(
    winston.format.timestamp({ format: "YYYY-MM-DD HH:mm:ss" }),
    winston.format.errors({ stack: true }),
    winston.format.splat(),
    winston.format.json(),
  ),

  defaultMeta: { service: "api-monitoring" },

  transports: [
    new winston.transports.File({ filename: "logs/error.log", level: "error" }),
    new winston.transports.File({ filename: "logs/combined.log" }),
  ],
});

// Always log to stdout so `docker logs` / orchestrators can stream output (12-factor).
// In production use JSON lines; locally use readable colorized output.
logger.add(
  new winston.transports.Console({
    format:
      config.node_env === "production"
        ? winston.format.combine(
            winston.format.timestamp({ format: "YYYY-MM-DD HH:mm:ss" }),
            winston.format.errors({ stack: true }),
            winston.format.json(),
          )
        : winston.format.combine(
            winston.format.colorize(),
            winston.format.simple(),
          ),
  }),
);

export default logger;
