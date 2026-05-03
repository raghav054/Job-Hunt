const express = require("express");
const router = express.Router();
const { fetchJobs, normalizeJob, computeAnalytics } = require("../jobService");
const { Parser } = require("json2csv");

/**
 * POST /api/search
 * Body: { searchTerm, location, sites, remoteWork, jobType, hoursOld, resultsWanted, distance, countryCode }
 */
router.post("/search", async (req, res) => {
  try {
    const params = req.body;

    if (!params.searchTerm) {
      return res.status(400).json({ error: "searchTerm is required" });
    }

    if (!process.env.RAPIDAPI_KEY || process.env.RAPIDAPI_KEY === "YOUR_RAPIDAPI_KEY_HERE") {
      return res.status(500).json({
        error: "API key not configured",
        message: "Please set your RAPIDAPI_KEY in the .env file. Get a free key at https://rapidapi.com/letscrape-6bRBa3QguO5/api/jsearch",
      });
    }

    const { jobs: rawJobs, errors } = await fetchJobs(params);
    const normalized = rawJobs.map((j) => normalizeJob(j));
    const analytics = computeAnalytics(normalized);

    res.json({
      success: true,
      jobs: normalized,
      analytics,
      errors: errors.length > 0 ? errors : undefined,
    });
  } catch (err) {
    console.error("Search error:", err.message);
    res.status(500).json({ error: "Search failed", message: err.message });
  }
});

/**
 * POST /api/export/csv
 * Body: { jobs: [...], format: 'detailed'|'summary'|'glance' }
 */
router.post("/export/csv", (req, res) => {
  try {
    const { jobs, format } = req.body;

    if (!jobs || !Array.isArray(jobs)) {
      return res.status(400).json({ error: "jobs array required" });
    }

    let fields;
    if (format === "glance") {
      fields = ["title", "company", "location", "jobType", "source"];
    } else if (format === "summary") {
      fields = ["title", "company", "location", "jobType", "isRemote", "salaryMin", "salaryMax", "salaryCurrency", "source", "postedAt", "applyLink"];
    } else {
      fields = [
        "title", "company", "location", "isRemote", "jobType",
        "salaryMin", "salaryMax", "salaryCurrency", "salaryPeriod",
        "source", "postedAt", "applyLink", "companyWebsite",
        "skills", "shortDescription",
      ];
    }

    const parser = new Parser({ fields });
    const csv = parser.parse(jobs.map((j) => ({
      ...j,
      skills: Array.isArray(j.skills) ? j.skills.join(", ") : "",
    })));

    res.setHeader("Content-Type", "text/csv");
    res.setHeader("Content-Disposition", `attachment; filename=jobs_${format}_${Date.now()}.csv`);
    res.send(csv);
  } catch (err) {
    console.error("Export error:", err.message);
    res.status(500).json({ error: "Export failed", message: err.message });
  }
});

/**
 * GET /api/health
 */
router.get("/health", (req, res) => {
  res.json({
    status: "ok",
    apiKeySet: !!(process.env.RAPIDAPI_KEY && process.env.RAPIDAPI_KEY !== "YOUR_RAPIDAPI_KEY_HERE"),
    timestamp: new Date().toISOString(),
  });
});

module.exports = router;
