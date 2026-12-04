import express, { Application, ErrorRequestHandler } from "express";
import cors from "cors";
import helmet from "helmet";
import compression from "compression";
import cookieParser from "cookie-parser";
import morgan from "morgan";
import rateLimit from "express-rate-limit";
import multer from "multer";
import resumeRoutes from "./routes/resume.routes";
import { UnsupportedResumeError } from "./middlewares/upload.middleware";

import logger from "./utils/logger";
import authRoutes from "./routes/auth.routes";
import prisma from "./lib/prisma";
import analyzeRoutes from "./routes/analyze.routes";
import interviewRoutes from "./routes/interview.routes"

const app: Application = express();

if (process.env.VERCEL === "1") {
  app.set("trust proxy", 1);
}

app.use(helmet());

app.use(
  cors({
    origin: process.env.FRONTEND_URL || "http://localhost:3000",
    credentials: true,
  })
);

app.use(compression());

app.use(express.json({ limit: "256kb" }));
app.use(express.urlencoded({ extended: true }));

app.use(cookieParser());

const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 10,
  message: {
    status: "error",
    message: "Too many attempts, please try again later",
  },
  standardHeaders: true,
  legacyHeaders: false,
});

const analyzeLimiter = rateLimit({
  windowMs: 60 * 60 * 1000,
  max: 20,
  message: {
    status: "error",
    message: "Analysis limit reached, please try again in an hour",
  },
  standardHeaders: true,
  legacyHeaders: false,
});

const morganStream = {
  write: (message: string) => {
    logger.http(message.trim());
  },
};

app.use(morgan("combined", { stream: morganStream }));

app.use("/api", (_req, res, next) => {
  res.set("Cache-Control", "no-store");
  next();
});

app.get("/api/health", (_req, res) => {
  res.status(200).json({
    status: "ok",
    timestamp: new Date().toISOString(),
  });
});

app.use("/api/auth", authLimiter, authRoutes);
app.use("/api/resumes",resumeRoutes);
app.use("/api/analyze",analyzeLimiter,analyzeRoutes);
app.use("/api/interview",analyzeLimiter,interviewRoutes)

app.get("/api/db-check", async (_req, res) => {
  try {
    await prisma.user.count();
    res.status(200).json({ status: "Connected" });
  } catch (err) {
    logger.error("Database check failed", { error: (err as Error).message });
    res.status(503).json({ status: "error", message: "Database unavailable" });
  }
});

const handleError: ErrorRequestHandler = (err, _req, res, next) => {
  if (res.headersSent) {
    next(err);
    return;
  }
  if (err instanceof UnsupportedResumeError) {
    res.status(415).json({ status: "error", message: err.message });
    return;
  }
  if (err instanceof multer.MulterError) {
    const tooLarge = err.code === "LIMIT_FILE_SIZE";
    res.status(tooLarge ? 413 : 400).json({
      status: "error",
      message: tooLarge ? "PDF files must be 4 MB or smaller" : "Invalid résumé upload",
    });
    return;
  }
  if (err.type === "entity.parse.failed" || err.type === "entity.too.large") {
    const tooLarge = err.type === "entity.too.large";
    res.status(tooLarge ? 413 : 400).json({
      status: "error",
      message: tooLarge ? "Request body too large" : "Invalid JSON request",
    });
    return;
  }
  logger.error("Unhandled API request error", { error: err.message });
  res.status(500).json({ status: "error", message: "Something went wrong" });
};

app.use(handleError);

export default app;
