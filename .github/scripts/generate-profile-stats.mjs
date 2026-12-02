import fs from "node:fs";
import path from "node:path";

const USER = "Kunal9608";
const API = "https://api.github.com";
const TOKEN = process.env.GITHUB_TOKEN;

const headers = {
  "Accept": "application/vnd.github+json",
  "X-GitHub-Api-Version": "2022-11-28",
  "User-Agent": "Kunal9608-profile-stats"
};
if (TOKEN) headers.Authorization = "Bearer " + TOKEN;

async function getJson(url, optional = false) {
  const response = await fetch(url, { headers });
  if (!response.ok) {
    if (optional) return [];
    throw new Error("GitHub API " + response.status + " for " + url);
  }
  return response.json();
}

function xml(value) {
  return String(value ?? "").replace(/[&<>"']/g, ch => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&apos;"
  })[ch]);
}

function number(value) {
  return new Intl.NumberFormat("en-IN").format(value || 0);
}

function statCard(x, label, value, note, accent) {
  return [
    '<rect x="' + x + '" y="108" width="265" height="119" rx="16" fill="#182437"/>',
    '<rect x="' + (x + 20) + '" y="129" width="4" height="49" rx="2" fill="' + accent + '"/>',
    '<text x="' + (x + 41) + '" y="145" fill="#9EACC0" font-family="IBM Plex Mono,monospace" font-size="11" letter-spacing="1.5">' + xml(label.toUpperCase()) + '</text>',
    '<text x="' + (x + 40) + '" y="190" fill="#F4F1EA" font-family="Space Grotesk,Arial,sans-serif" font-size="39" font-weight="700">' + xml(number(value)) + '</text>',
    '<text x="' + (x + 41) + '" y="211" fill="#AEBACB" font-family="Space Grotesk,Arial,sans-serif" font-size="11">' + xml(note) + '</text>'
  ].join("");
}

async function main() {
  const profile = await getJson(API + "/users/" + USER);
  const repos = await getJson(API + "/users/" + USER + "/repos?per_page=100&type=owner&sort=updated");
  const originalRepos = repos.filter(repo => !repo.fork && !repo.archived);
  const stars = repos.reduce((sum, repo) => sum + (repo.stargazers_count || 0), 0);
  const forks = repos.reduce((sum, repo) => sum + (repo.forks_count || 0), 0);

  // This is a repository-count view of primary languages, not a line-of-code estimate.
  const languageCounts = new Map();
  for (const repo of originalRepos) {
    if (repo.language) languageCounts.set(repo.language, (languageCounts.get(repo.language) || 0) + 1);
  }
  const languages = [...languageCounts.entries()].sort((a, b) => b[1] - a[1]).slice(0, 6);

  // GitHub's public events endpoint exposes recent public activity only.
  const events = [];
  for (let page = 1; page <= 3; page++) {
    const batch = await getJson(API + "/users/" + USER + "/events/public?per_page=100&page=" + page, true);
    if (!Array.isArray(batch) || batch.length === 0) break;
    events.push(...batch);
    if (batch.length < 100) break;
  }

  const now = new Date();
  const rangeStart = new Date(now.getTime() - 84 * 24 * 60 * 60 * 1000);
  const buckets = Array(12).fill(0);
  for (const event of events) {
    const created = new Date(event.created_at);
    if (Number.isNaN(created.getTime()) || created < rangeStart || created > now) continue;
    const index = Math.min(11, Math.floor((created.getTime() - rangeStart.getTime()) / (7 * 24 * 60 * 60 * 1000)));
    buckets[index] += 1;
  }

  const updated = now.toLocaleDateString("en-IN", { day: "2-digit", month: "short", year: "numeric", timeZone: "UTC" });
  const accents = ["#E7A47F", "#9CCBF0", "#8FD3C7", "#C8B4E6"];
  const statSvg = [
    '<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="420" viewBox="0 0 1200 420" role="img" aria-labelledby="t d">',
    '<title id="t">Kunal Dixit — GitHub overview</title>',
    '<desc id="d">Live public GitHub repository, star, fork, follower and primary language statistics.</desc>',
    '<defs><linearGradient id="bg" x1="0" y1="0" x2="1" y2="1"><stop stop-color="#101A29"/><stop offset="1" stop-color="#192A40"/></linearGradient><radialGradient id="glow"><stop stop-color="#7694C7" stop-opacity=".14"/><stop offset="1" stop-color="#7694C7" stop-opacity="0"/></radialGradient></defs>',
    '<rect width="1200" height="420" rx="20" fill="url(#bg)"/>',
    '<ellipse cx="1090" cy="0" rx="420" ry="260" fill="url(#glow)"/>',
    '<text x="36" y="44" fill="#9EACC0" font-family="IBM Plex Mono,monospace" font-size="11" letter-spacing="2.2">GITHUB / PUBLIC PROFILE</text>',
    '<text x="1160" y="44" text-anchor="end" fill="#9EACC0" font-family="IBM Plex Mono,monospace" font-size="10">UPDATED ' + xml(updated.toUpperCase()) + '</text>',
    '<text x="36" y="83" fill="#F4F1EA" font-family="DM Serif Display,Georgia,serif" font-size="31">The work, in numbers.</text>',
    statCard(36, "Public repositories", profile.public_repos, "On GitHub", accents[0]),
    statCard(334, "Stars received", stars, "Across public repositories", accents[1]),
    statCard(632, "Forks", forks, "Across public repositories", accents[2]),
    statCard(930, "Followers", profile.followers, "GitHub community", accents[3]),
    '<text x="38" y="278" fill="#F4F1EA" font-family="Space Grotesk,Arial,sans-serif" font-size="17" font-weight="700">Languages across public repositories</text>',
    '<text x="1160" y="278" text-anchor="end" fill="#9EACC0" font-family="IBM Plex Mono,monospace" font-size="10">PRIMARY LANGUAGE · REPOSITORY COUNT</text>'
  ];

  if (languages.length) {
    const slot = 1128 / languages.length;
    languages.forEach(([name, count], index) => {
      const x = 38 + index * slot;
      const color = ["#E7A47F", "#9CCBF0", "#8FD3C7", "#C8B4E6", "#E6CB92", "#D39BAF"][index % 6];
      statSvg.push(
        '<rect x="' + x + '" y="299" width="' + (slot - 12) + '" height="86" rx="12" fill="#202F43"/>',
        '<circle cx="' + (x + 19) + '" cy="322" r="4" fill="' + color + '"/>',
        '<text x="' + (x + 31) + '" y="326" fill="#F1F0EB" font-family="Space Grotesk,Arial,sans-serif" font-size="14" font-weight="700">' + xml(name) + '</text>',
        '<text x="' + (x + 18) + '" y="360" fill="#AEBACB" font-family="IBM Plex Mono,monospace" font-size="11">' + count + (count === 1 ? " repository" : " repositories") + '</text>'
      );
    });
  } else {
    statSvg.push('<text x="40" y="335" fill="#AEBACB" font-family="Space Grotesk,Arial,sans-serif" font-size="14">Language data is not available yet.</text>');
  }
  statSvg.push('<text x="38" y="405" fill="#7F91A8" font-family="IBM Plex Mono,monospace" font-size="9" letter-spacing="1.2">PUBLIC DATA ONLY · LANGUAGE COUNTS USE EACH REPOSITORY’S PRIMARY LANGUAGE</text>');
  statSvg.push("</svg>");

  const max = Math.max(1, ...buckets);
  const bars = [];
  const startX = 56;
  const step = 91;
  buckets.forEach((count, index) => {
    const x = startX + index * step;
    const h = count === 0 ? 3 : Math.max(7, Math.round((count / max) * 105));
    const y = 205 - h;
    bars.push(
      '<rect x="' + x + '" y="98" width="54" height="107" rx="10" fill="#1A293B"/>',
      '<rect x="' + x + '" y="' + y + '" width="54" height="' + h + '" rx="8" fill="' + (index === 11 ? "#E7A47F" : "#7F9FC9") + '" opacity="' + (count === 0 ? ".30" : ".96") + '"/>',
      '<text x="' + (x + 27) + '" y="228" text-anchor="middle" fill="#AEBACB" font-family="IBM Plex Mono,monospace" font-size="10">W' + String(index + 1).padStart(2, "0") + '</text>',
      '<text x="' + (x + 27) + '" y="' + Math.max(88, y - 8) + '" text-anchor="middle" fill="#F4F1EA" font-family="Space Grotesk,Arial,sans-serif" font-size="11">' + count + '</text>'
    );
  });

  const totalEvents = buckets.reduce((sum, value) => sum + value, 0);
  const activitySvg = [
    '<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="270" viewBox="0 0 1200 270" role="img" aria-labelledby="t d">',
    '<title id="t">Kunal Dixit — recent public GitHub activity</title>',
    '<desc id="d">Weekly counts of public GitHub events across the most recent twelve weeks.</desc>',
    '<defs><linearGradient id="bg" x1="0" y1="0" x2="1" y2="1"><stop stop-color="#101A29"/><stop offset="1" stop-color="#192A40"/></linearGradient></defs>',
    '<rect width="1200" height="270" rx="20" fill="url(#bg)"/>',
    '<text x="36" y="42" fill="#9EACC0" font-family="IBM Plex Mono,monospace" font-size="11" letter-spacing="2.1">RECENT ACTIVITY / 12 WEEKS</text>',
    '<text x="1160" y="42" text-anchor="end" fill="#E7A47F" font-family="Space Grotesk,Arial,sans-serif" font-size="14" font-weight="700">' + number(totalEvents) + ' PUBLIC EVENTS</text>',
    '<text x="36" y="68" fill="#B9C4D2" font-family="Space Grotesk,Arial,sans-serif" font-size="12">Public events visible through GitHub’s API · private contributions are not included</text>',
    bars.join(""),
    '<text x="56" y="251" fill="#8192A8" font-family="IBM Plex Mono,monospace" font-size="9">12 WEEKS AGO</text>',
    '<text x="1147" y="251" text-anchor="end" fill="#8192A8" font-family="IBM Plex Mono,monospace" font-size="9">MOST RECENT WEEK</text>',
    "</svg>"
  ].join("");

  fs.mkdirSync(path.join(process.cwd(), "assets"), { recursive: true });
  fs.writeFileSync(path.join("assets", "github-overview.svg"), statSvg.join(""), "utf8");
  fs.writeFileSync(path.join("assets", "github-activity.svg"), activitySvg, "utf8");
  console.log("Generated profile stats:", {
    repositories: profile.public_repos,
    stars,
    forks,
    followers: profile.followers,
    languages: languages.length,
    publicEvents12Weeks: totalEvents
  });
}

main().catch(error => {
  console.error(error);
  process.exitCode = 1;
});