require("dotenv").config();
const express = require("express");
const cors = require("cors");
const rateLimit = require("express-rate-limit");
const path = require("path");

const jobRoutes = require("./routes/jobs");

const app = express();
const PORT = process.env.PORT || 3000;

// ── Middleware ────────────────────────────────────────────
app.use(cors());
app.use(express.json());
app.use(express.static(path.join(__dirname, "public")));

// Rate limit: 30 search requests per 5 minutes
const searchLimiter = rateLimit({
  windowMs: 5 * 60 * 1000,
  max: 30,
  message: { error: "Too many requests, please wait a moment and try again." },
});
app.use("/api/search", searchLimiter);

// ── Routes ────────────────────────────────────────────────
app.use("/api", jobRoutes);

// ── Serve frontend for all other routes ──────────────────
app.get("*", (req, res) => {
  res.sendFile(path.join(__dirname, "public", "index.html"));
});

// ── Start ─────────────────────────────────────────────────
app.listen(PORT, () => {
  console.log(`\n🚀 Job Scraper running at http://localhost:${PORT}`);
  console.log(`📋 API Key: ${process.env.RAPIDAPI_KEY ? "✅ Set" : "❌ Not set — add to .env"}`);
  console.log(`\nPress Ctrl+C to stop.\n`);
});
