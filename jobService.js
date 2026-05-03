const axios = require("axios");

const BASE_URL = "https://jsearch.p.rapidapi.com";

const HEADERS = () => ({
  "x-rapidapi-key": process.env.RAPIDAPI_KEY,
  "x-rapidapi-host": process.env.RAPIDAPI_HOST || "jsearch.p.rapidapi.com",
});

/**
 * Build a smart search query string from filters
 */
function buildQuery(params) {
  let q = params.searchTerm || "Software Engineer";
  if (params.location) q += ` in ${params.location}`;
  if (params.remoteWork === "remote") q += " remote";
  return q;
}

/**
 * Map JSearch employment_type param
 */
function mapJobType(jobType) {
  const map = {
    fulltime: "FULLTIME",
    parttime: "PARTTIME",
    contract: "CONTRACTOR",
    internship: "INTERN",
  };
  return map[jobType] || null;
}

/**
 * Map date_posted filter
 */
function mapDatePosted(hours) {
  if (!hours || hours === "all") return null;
  const h = parseInt(hours);
  if (h <= 24) return "today";
  if (h <= 168) return "week";
  return "month";
}

/**
 * Fetch jobs from JSearch API
 */
async function fetchJobs(params) {
  const query = buildQuery(params);
  const numPages = Math.ceil(Math.min(parseInt(params.resultsWanted) || 10, 100) / 10);

  const employmentType = mapJobType(params.jobType);
  const datePosted = mapDatePosted(params.hoursOld);

  const allJobs = [];
  const errors = [];

  for (let page = 1; page <= numPages; page++) {
    try {
      const queryParams = {
        query,
        page: String(page),
        num_pages: "1",
        country: params.countryCode || "us",
      };

      if (employmentType) queryParams.employment_types = employmentType;
      if (datePosted) queryParams.date_posted = datePosted;
      if (params.distance) queryParams.radius = String(params.distance);

      const response = await axios.get(`${BASE_URL}/search`, {
        headers: HEADERS(),
        params: queryParams,
        timeout: 15000,
      });

      const jobs = response.data?.data || [];
      allJobs.push(...jobs);

      if (jobs.length < 10) break;
    } catch (err) {
      const msg = err.response?.data?.message || err.message;
      errors.push(`Page ${page}: ${msg}`);
      break;
    }
  }

  return { jobs: allJobs, errors };
}

/**
 * Normalize raw JSearch job into our schema
 */
function normalizeJob(raw, source) {
  const salary = extractSalary(raw);
  return {
    id: raw.job_id,
    title: raw.job_title || "N/A",
    company: raw.employer_name || "N/A",
    companyLogo: raw.employer_logo || null,
    companyWebsite: raw.employer_website || null,
    location: formatLocation(raw),
    isRemote: raw.job_is_remote || false,
    jobType: raw.job_employment_type || "N/A",
    postedAt: raw.job_posted_at_datetime_utc || null,
    applyLink: raw.job_apply_link || null,
    source: raw.job_publisher || source || "Unknown",
    description: raw.job_description || "",
    shortDescription: (raw.job_description || "").slice(0, 300).trim() + "...",
    salaryMin: salary.min,
    salaryMax: salary.max,
    salaryCurrency: salary.currency,
    salaryPeriod: salary.period,
    skills: extractSkills(raw),
    highlights: raw.job_highlights || {},
  };
}

function formatLocation(raw) {
  const parts = [raw.job_city, raw.job_state, raw.job_country].filter(Boolean);
  return parts.join(", ") || "Location N/A";
}

function extractSalary(raw) {
  return {
    min: raw.job_min_salary || null,
    max: raw.job_max_salary || null,
    currency: raw.job_salary_currency || "USD",
    period: raw.job_salary_period || null,
  };
}

function extractSkills(raw) {
  const desc = (raw.job_description || "").toLowerCase();
  const commonSkills = [
    "javascript", "python", "java", "react", "node.js", "sql", "aws",
    "typescript", "docker", "kubernetes", "go", "rust", "c++", "c#",
    "ruby", "php", "swift", "kotlin", "angular", "vue", "django",
    "flask", "spring", "excel", "tableau", "power bi", "figma",
  ];
  return commonSkills.filter((s) => desc.includes(s)).slice(0, 8);
}

/**
 * Compute analytics from normalized jobs
 */
function computeAnalytics(jobs) {
  const salaryJobs = jobs.filter((j) => j.salaryMin || j.salaryMax);
  const avgSalary =
    salaryJobs.length > 0
      ? Math.round(
          salaryJobs.reduce((sum, j) => sum + (j.salaryMin || j.salaryMax || 0), 0) /
            salaryJobs.length
        )
      : null;

  const sourceCount = {};
  const companyCount = {};
  const jobTypeCount = { remote: 0, onsite: 0 };

  jobs.forEach((j) => {
    sourceCount[j.source] = (sourceCount[j.source] || 0) + 1;
    companyCount[j.company] = (companyCount[j.company] || 0) + 1;
    if (j.isRemote) jobTypeCount.remote++;
    else jobTypeCount.onsite++;
  });

  const topCompanies = Object.entries(companyCount)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 5)
    .map(([name, count]) => ({ name, count }));

  const bySource = Object.entries(sourceCount).map(([name, count]) => ({ name, count }));

  return {
    totalFound: jobs.length,
    avgSalary,
    topCompanies,
    bySource,
    remoteVsOnsite: jobTypeCount,
    salaryDataAvailable: salaryJobs.length,
    jobTypeDistribution: getJobTypeDistribution(jobs),
  };
}

function getJobTypeDistribution(jobs) {
  const dist = {};
  jobs.forEach((j) => {
    const t = j.jobType || "Unknown";
    dist[t] = (dist[t] || 0) + 1;
  });
  return Object.entries(dist).map(([type, count]) => ({ type, count }));
}

module.exports = { fetchJobs, normalizeJob, computeAnalytics };
