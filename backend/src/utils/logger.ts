import winston from "winston";
import { env } from "../config/env";

const { combine, timestamp, printf, colorize, json } = winston.format;

const consoleFormat = combine(
  colorize(),
  timestamp({ format: "YYYY-MM-DD HH:mm:ss" }),
  printf(({ level, message, timestamp, ...meta }) => {
    const metaStr = Object.keys(meta).length
      ? JSON.stringify(meta)
      : "";

    return `[${timestamp}] ${level}: ${message} ${metaStr}`;
  })
);

const logger = winston.createLogger({
  levels: {
    error: 0,
    warn: 1,
    info: 2,
    http: 3,
    debug: 4,
  },

  level: env.LOG_LEVEL,

  transports: [
    new winston.transports.Console({
      format: env.NODE_ENV === "production" ? combine(timestamp(), json()) : consoleFormat,
    }),
  ],
});

winston.addColors({
  http: "magenta",
});

export default logger;
