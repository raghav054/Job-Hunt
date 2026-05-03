# 🚀 JobHunt — LinkedIn · Indeed · Glassdoor Job Scraper

A full-stack job search app that pulls **real-time listings** from LinkedIn, Indeed, Glassdoor, and 20+ other boards via the **JSearch API** (RapidAPI).

---

## 📁 Project Structure

```
job-scraper/
├── server.js               ← Express server entry point
├── package.json
├── .env.example            ← Copy to .env and fill your key
├── routes/
│   └── jobs.js             ← API routes (/api/search, /api/export/csv)
├── services/
│   └── jobService.js       ← JSearch API integration + data normalization
└── public/
    └── index.html          ← Complete frontend (HTML/CSS/JS)
```

---

## ⚡ Quick Start

### 1. Install dependencies
```bash
npm install
```

### 2. Set up your API key

```bash
cp .env.example .env
```

Open `.env` and fill in your key:
```env
RAPIDAPI_KEY=your_key_here
```

**Get a free RapidAPI key:**
1. Go to https://rapidapi.com/letscrape-6bRBa3QguO5/api/jsearch
2. Sign up (free) → Subscribe to the free tier
3. Copy your API key from the dashboard

The **free tier** gives you **200 requests/month** — enough for development.

### 3. Run the server
```bash
# Development (auto-restart on changes)
npm run dev

# Production
npm start
```

### 4. Open in browser
```
http://localhost:3000
```

---

## 🔌 API Endpoints

### `POST /api/search`
Search for jobs with filters.

**Request body:**
```json
{
  "searchTerm": "Software Engineer",
  "location": "New York, NY",
  "resultsWanted": 20,
  "remoteWork": "all",       // "all" | "remote" | "onsite"
  "jobType": "fulltime",     // "" | "fulltime" | "parttime" | "contract" | "internship"
  "hoursOld": "168",         // "all" | "24" | "72" | "168" | "720"
  "countryCode": "us",
  "distance": "25"
}
```

**Response:**
```json
{
  "success": true,
  "jobs": [...],
  "analytics": {
    "totalFound": 18,
    "avgSalary": 125000,
    "topCompanies": [...],
    "bySource": [...],
    "remoteVsOnsite": { "remote": 7, "onsite": 11 }
  }
}
```

### `POST /api/export/csv`
Download jobs as CSV.

**Request body:**
```json
{
  "jobs": [...],
  "format": "detailed"   // "detailed" | "summary" | "glance"
}
```

### `GET /api/health`
Check if the API key is configured.

---

## ✨ Features

| Feature | Details |
|---|---|
| **Multi-site search** | LinkedIn, Indeed, Glassdoor & 20+ boards via JSearch |
| **Salary data** | Min/max salary when available |
| **Remote filter** | All / Remote only / On-site only |
| **Job type filter** | Full-time, Part-time, Contract, Internship |
| **Date filter** | Last 24h, 3 days, week, month |
| **60+ countries** | Country code filter |
| **Distance filter** | Radius in miles |
| **Output formats** | Detailed / Summary / Glance view |
| **CSV export** | Download in selected format |
| **Analytics** | Total jobs, avg salary, remote %, top companies, by source |
| **Skill extraction** | Auto-extracts tech skills from job descriptions |
| **Rate limiting** | 30 searches per 5 minutes |

---

## 🛡️ Rate Limits

- **App level**: 30 API calls per 5 minutes (configurable in `server.js`)
- **JSearch free tier**: 200 requests/month
- **JSearch basic tier**: 500 requests/month ($10/mo)

---

## 🚀 Deployment

### Vercel (frontend + serverless)
Convert routes to Vercel serverless functions or use Railway/Render for full Node.js hosting.

### Railway / Render
1. Push to GitHub
2. Connect repo to Railway or Render
3. Set `RAPIDAPI_KEY` as an environment variable
4. Deploy

---

## 📝 Notes

- All job data is **scraped in real-time** — no caching by default
- The JSearch API respects robots.txt and only accesses publicly listed jobs
- No spam: results are deduplicated by the API
- Works globally with country-specific search
