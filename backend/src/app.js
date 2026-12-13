import express from "express";
import cors from "cors";
import swaggerUi from "swagger-ui-express";
import { checkDbConnection } from "./config/db.js";
import { openApiSpec } from "./docs/openapi.js";
import authRoutes from "./routes/authRoutes.js";
import eventRoutes from "./routes/eventRoutes.js";
import bookingRoutes from "./routes/bookingRoutes.js";
import { errorHandler } from "./utils/errors.js";

const app = express();

const allowedOrigins = process.env.CORS_ORIGIN
  ? process.env.CORS_ORIGIN.split(",")
      .map((origin) => origin.trim())
      .filter(Boolean)
  : null;

app.use(
  cors(
    allowedOrigins && allowedOrigins.length > 0
      ? {
          origin(origin, callback) {
            if (!origin || allowedOrigins.includes(origin)) {
              callback(null, true);
            } else {
              callback(null, false);
            }
          },
          credentials: true,
        }
      : undefined
  )
);
app.use(express.json());

app.get("/", (_req, res) => {
  res.json({ message: "Ticket Booking System API is running" });
});

app.get("/api/health", async (_req, res) => {
  const db = await checkDbConnection();
  const statusCode = db.ok ? 200 : 503;
  res.status(statusCode).json({
    status: db.ok ? "ok" : "degraded",
    database: db,
  });
});

app.get("/api/docs.json", (_req, res) => {
  res.json(openApiSpec);
});

app.use(
  "/api/docs",
  swaggerUi.serve,
  swaggerUi.setup(openApiSpec, {
    explorer: true,
    customSiteTitle: "Event Ticket Booking API Docs",
  })
);

app.get("/api-docs", (_req, res) => {
  res.redirect(302, "/api/docs");
});

app.use("/api/auth", authRoutes);
app.use("/api/events", eventRoutes);
app.use("/api", bookingRoutes);

app.use(errorHandler);

export default app;
