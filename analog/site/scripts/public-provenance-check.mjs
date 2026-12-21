import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const siteDir = path.dirname(path.dirname(fileURLToPath(import.meta.url)));
const trackDir = path.dirname(siteDir);
const repoDir = path.dirname(trackDir);
const siteOnly = process.argv.includes("--site-only");
const siteRoots = ["src", "public/data", "dist"]
  .map((name) => path.join(siteDir, name))
  .filter((candidate) => fs.existsSync(candidate));
siteRoots.push(path.join(siteDir, "index.html"));
const publicationRoots = (
  siteOnly
    ? [
        path.join(trackDir, "skills"),
        path.join(trackDir, "reports"),
      ]
    : [
        path.join(trackDir, "skills"),
        path.join(trackDir, "reports"),
        path.join(trackDir, "tasks"),
      ]
).filter((candidate) => fs.existsSync(candidate));

const textExtensions = new Set([
  ".csv", ".css", ".html", ".inc", ".js", ".json", ".jsonl", ".jsx", ".map", ".md",
  ".mjs", ".py", ".sh", ".spi", ".spice", ".svg", ".toml", ".ts", ".tsx", ".txt",
  ".yaml", ".yml",
]);
const forbidden = [
  ["collaboration document domain", new RegExp(["fei", "shu\\.cn"].join(""), "i")],
  ["collaboration source name", new RegExp(["fei", "shu"].join(""), "i")],
  ["collaboration platform domain", new RegExp(["lark", "suite(?:\\.com)?"].join(""), "i")],
  ["internal source revision", /revision[\s_-]*96/i],
  ["internal selection marker", /selection[\s_-]*commit/i],
  ["internal selection identifier", new RegExp(["28af", "490f"].join(""), "i")],
  ["local filesystem path", /(?:^|[\s"'=:(])\/(?:home|Users)\//],
  ["private operations repository", new RegExp(["analog-arena", "-vela"].join(""), "i")],
  ["private coordinator repository", new RegExp(["agent-tmux", "-fei", "shu-bot"].join(""), "i")],
  ["internal run host", /\bvela-prod\b/i],
  ["internal artifact storage", /(?:^|[\s"'=:(])\/?\.vela_io(?:\/|\b)/i],
  ["internal agent state", /\/root\/\.claude(?:\/|\b)/i],
  ["private contributor repository", new RegExp([
    "github\\.com/Arcadia-1/analog-design-bench",
    "-[a-z0-9-]+",
  ].join(""), "i")],
];
const forbiddenPublishedFields = [
  ["internal source field", /(?:^|["',])(?:frozen_)?source_commit["',:=]/im],
  ["internal runner field", /(?:^|["',])snippet_version["',:=]/im],
  ["internal launcher field", /(?:^|["',])launch_key["',:=]/im],
];

// Runtime credentials that agents can print from their environment. A value is
// a violation unless it has already been replaced by a redaction placeholder.
const credentialPatterns = [
  ["credential assignment", new RegExp(
    "(?:(?:(?<=\\\\n)|\\b)[A-Z0-9_]*(?:API_KEY|AUTH_TOKEN|ACCESS_TOKEN|SECRET_KEY|CLIENT_SECRET|SECRET|PASSWORD)"
      + "|(?:(?<=\\\\n)|\\b)(?:api[_-]?key|apiKey|access[_-]?token|accessToken|auth[_-]?token|authToken|client[_-]?secret|"
      + "Vela-Access-Token|vela-access-token))\\b"
      + "[\"']?\\s*(?:\\(\\s*)?[:=]\\s*[\"']?(?!<redacted)[^\\s\"'\\\\<>,;)]{8,}",
  )],
  ["runtime gateway header", /(?:(?<=\\n)|\b)X-(?:Creator|Budget-[A-Za-z-]+|Vela-[A-Za-z-]+|Neo-Session-ID|Session-ID|Sub-Module|Biz-Id|Gateway-Features)["']?\s*[:=]\s*["']?(?!<redacted)[^\s"'\\<>,;]+/],
  ["runtime endpoint or pod identity", /(?:(?<=\\n)|\b)(?:[A-Z][A-Z0-9_]*_BASE_URL|[A-Z][A-Z0-9_]*_CUSTOM_HEADERS|KUBERNETES_[A-Z0-9_]+|POD_(?:NAME|IP|NAMESPACE|UID))\b["']?\s*(?:\(\s*)?[:=]\s*["']?(?!<redacted)[^\s"'\\]+/],
  ["JSON web token", /\beyJ[A-Za-z0-9_-]{8,}\.eyJ[A-Za-z0-9_-]{8,}\.[A-Za-z0-9_-]{8,}/],
  ["runtime budget number", /\bBUD-\d{8}-[A-Za-z0-9]{6,}\b/],
];
const credentialMarkers = [
  "vela-access-token", "api_key", "apikey", "x-budget", "access_token",
  "authorization", "secret", "password", "auth_token",
];

// Base64 JSON ("eyJ" = '{"') packs gateway tokens and keys into one opaque value.
function base64CredentialBlob(content) {
  for (const match of content.matchAll(/\beyJ[A-Za-z0-9+/_-]{12,}={0,2}/g)) {
    let body = match[0].replace(/=+$/, "").replace(/-/g, "+").replace(/_/g, "/");
    body = body.slice(0, body.length - (body.length % 4));
    const decoded = Buffer.from(body, "base64").toString("utf8").toLowerCase();
    if (credentialMarkers.some((marker) => decoded.includes(marker))) return true;
  }
  return false;
}

function filesUnder(candidate) {
  if (!fs.existsSync(candidate)) return [];
  const stat = fs.statSync(candidate);
  if (stat.isFile()) return [candidate];
  return fs.readdirSync(candidate, { withFileTypes: true }).flatMap((entry) =>
    filesUnder(path.join(candidate, entry.name))
  );
}

const violations = [];
const siteFiles = siteRoots.flatMap(filesUnder);
const siteFileSet = new Set(siteFiles);
const privateSourceRepository = new RegExp(["github\\.com/Arcadia-1/analog", "-arena(?:[/?#\"']|$)"].join(""), "i");
const publicationFiles = publicationRoots.flatMap(filesUnder);
let inspected = 0;
for (const file of [...siteFiles, ...publicationFiles]) {
  if (!textExtensions.has(path.extname(file))) continue;
  inspected += 1;
  const content = fs.readFileSync(file, "utf8");
  if (siteFileSet.has(file) && privateSourceRepository.test(content)) {
    violations.push(`${path.relative(repoDir, file)}: private source repository link`);
  }
  for (const [label, pattern] of forbidden) {
    if (pattern.test(content)) violations.push(`${path.relative(repoDir, file)}: ${label}`);
  }
  for (const [label, pattern] of credentialPatterns) {
    if (pattern.test(content)) violations.push(`${path.relative(repoDir, file)}: ${label}`);
  }
  if (base64CredentialBlob(content)) {
    violations.push(`${path.relative(repoDir, file)}: encoded runtime credential`);
  }
  if (file.endsWith("result.json") || file.includes(`${path.sep}reports${path.sep}`)) {
    for (const [label, pattern] of forbiddenPublishedFields) {
      if (pattern.test(content)) violations.push(`${path.relative(repoDir, file)}: ${label}`);
    }
  }
}

if (violations.length) {
  console.error("Public provenance check failed:\n" + violations.join("\n"));
  process.exit(1);
}

console.log(`Public provenance check passed (${inspected} text files inspected).`);
