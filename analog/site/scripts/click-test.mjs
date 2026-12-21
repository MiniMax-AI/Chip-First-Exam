/* Ad-hoc interaction test for the task page file explorer (dev-only). */
import puppeteer from "puppeteer-core";

const CHROME = "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome";
const URL = "http://localhost:5173/tasks/sky130-ota-5t-gain40-pm60-noise50uv-pvt";
const SHOT_DIR = process.env.SHOT_DIR;

const browser = await puppeteer.launch({
  executablePath: CHROME,
  headless: "new",
  args: ["--window-size=1440,1200"],
});
const page = await browser.newPage();
await page.setViewport({ width: 1440, height: 1200 });

const results = [];
function check(name, ok, extra = "") {
  results.push(`${ok ? "PASS" : "FAIL"}  ${name}${extra ? ` — ${extra}` : ""}`);
}

async function clickByText(selector, text) {
  const handles = await page.$$(selector);
  for (const h of handles) {
    const t = (await h.evaluate((el) => el.textContent)).trim();
    const visible = await h.evaluate((el) => {
      const rect = el.getBoundingClientRect();
      const style = getComputedStyle(el);
      return rect.width > 0 && rect.height > 0 && style.visibility !== "hidden";
    });
    if (visible && t.startsWith(text)) {
      await h.click();
      return true;
    }
  }
  return false;
}

const fileHeader = async () =>
  page
    .$eval("nav[aria-label='Task files'] ~ div .truncate, nav[aria-label='Task files'] + div .truncate", (el) => el.textContent)
    .catch(() => page.$$eval("span.truncate", (els) => els.map((e) => e.textContent).join("|")));

await page.goto(URL, { waitUntil: "networkidle0", timeout: 30000 });
await page.waitForSelector("h1", { timeout: 15000 });

// 1. Trials panel open by default; explorer closed.
check("explorer closed initially", (await page.$("nav[aria-label='Task files']")) === null);
const initialBody = await page.evaluate(() => document.body.textContent);
check("trial results shown by default", initialBody.includes("claude-fable-5"));
const taskModelIdentity = await page.$("[data-model-id='gpt-5-6-sol-max']");
check("task model identity includes OpenAI logo", await taskModelIdentity
  ? await taskModelIdentity.$("img[alt='openai'][src='/logos/openai.svg']") !== null
  : false);
check("task model name links to the site model results", await taskModelIdentity
  ? await taskModelIdentity.$("a[href='/models/gpt-5-6-sol-max']") !== null
  : false);
check("task model effort is separate", await taskModelIdentity
  ? (await taskModelIdentity.$$eval("span", (els) => els.map((el) => el.textContent))).includes("[max]")
  : false);
if (SHOT_DIR) await page.screenshot({ path: `${SHOT_DIR}/model-identity-task.png`, fullPage: true });

// 2. Click Verifier tab.
check("clicked Verifier tab", await clickByText("button", "Verifier"));
await new Promise((r) => setTimeout(r, 400));
const nav1 = await page.$("nav[aria-label='Task files']");
check("tree appears after Verifier click", nav1 !== null);
const tree1 = nav1 ? await nav1.evaluate((el) => el.textContent) : "";
check(
  "tree scoped to verifier files",
  tree1.includes("verify.py") && tree1.includes("tb_center_frequency.spi") && !tree1.includes("solve.sh"),
  tree1.replace(/\s+/g, " ").slice(0, 120),
);
check("header shows first verifier file", (await fileHeader()).includes("tb_center_frequency.spi"));

// 3. Click a different file in the tree.
check("clicked utils.py in tree", await clickByText("nav[aria-label='Task files'] button", "utils.py"));
await new Promise((r) => setTimeout(r, 600));
check("header switched to utils.py", (await fileHeader()).includes("utils.py"));
const highlighted = await page.$(".code-viewer .shiki");
check("shiki highlighted content rendered", highlighted !== null);

// 4. Switch to Solution tab.
check("clicked Solution tab", await clickByText("button", "Solution"));
await new Promise((r) => setTimeout(r, 400));
const tree2 = await page.$eval("nav[aria-label='Task files']", (el) => el.textContent).catch(() => "");
check("tree scoped to solution files", tree2.includes("solve.sh") && !tree2.includes("verify.py"), tree2.replace(/\s+/g, " ").slice(0, 80));

// 5. SPICE files open directly as source code.
check("clicked circuit.spi", await clickByText("nav[aria-label='Task files'] button", "circuit.spi"));
await page.waitForSelector(".code-viewer", { timeout: 10000 });
check("SPICE code shown directly", (await page.$(".code-viewer")) !== null);
check("schematic controls absent", !(await page.evaluate(() => document.body.textContent)).includes("Schematic"));
check("schematic canvas absent", (await page.$("[data-schematic-policy]")) === null);

// 6. task.toml tab: tree hidden, toml shown.
check("clicked task.toml tab", await clickByText("button", "task.toml"));
await new Promise((r) => setTimeout(r, 600));
check("tree hidden for single file", (await page.$("nav[aria-label='Task files']")) === null);
const body = await page.evaluate(() => document.body.textContent);
check("toml content visible", body.includes("schema_version"));

// 7. Clicking active tab closes the explorer.
check("clicked task.toml tab again", await clickByText("button", "task.toml"));
await new Promise((r) => setTimeout(r, 300));
const closed = await page.evaluate(() => !document.body.textContent.includes("schema_version"));
check("explorer closes on second click", closed);

// 8. Trials tab reopens the results panel.
check("clicked Trials tab", await clickByText("button", "Trials"));
await new Promise((r) => setTimeout(r, 300));
const trialsBody = await page.evaluate(() => document.body.textContent);
check("trial results reappear via Trials tab", trialsBody.includes("claude-fable-5"));

// 9. Trial heading uses the same identity treatment and shows circuit source.
await page.goto(`${URL}/runs/gpt-5-6-sol-max/run-1`, {
  waitUntil: "networkidle0",
  timeout: 30000,
});
await page.waitForSelector("h1 [data-model-id='gpt-5-6-sol-max']", { timeout: 15000 });
const trialModelIdentity = await page.$("h1 [data-model-id='gpt-5-6-sol-max']");
check("trial heading includes OpenAI logo", await trialModelIdentity.$("img[alt='openai'][src='/logos/openai.svg']") !== null);
check("trial heading links model results", await trialModelIdentity.$("a[href='/models/gpt-5-6-sol-max']") !== null);
check("trial heading effort is separate", (await trialModelIdentity.$$eval("span", (els) => els.map((el) => el.textContent))).includes("[max]"));
await page.waitForSelector(".code-viewer", { timeout: 10000 });
check("trial circuit source shown directly", (await page.$(".code-viewer")) !== null);
check("trial schematic canvas absent", (await page.$("[data-schematic-policy]")) === null);
if (SHOT_DIR) await page.screenshot({ path: `${SHOT_DIR}/model-identity-trial.png`, fullPage: true });

console.log(results.join("\n"));
await browser.close();
process.exit(results.some((r) => r.startsWith("FAIL")) ? 1 : 0);
