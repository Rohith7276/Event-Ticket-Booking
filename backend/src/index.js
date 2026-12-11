import express from "express";
import cors from "cors";
import { checkDbConnection } from "./config/db.js";

const app = express();
const PORT = Number(process.env.PORT) || 5000;

app.use(cors());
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

app.listen(PORT, () => {
  console.log(`Server listening on http://localhost:${PORT}`);
});
