// Registration and backward-compatibility tests for the rename
// grok-haus / grok-chat-card -> ai-task-chat-card. Runs the card file in a
// real browser (Google Chrome via Playwright).
import { test, before, after } from "node:test";
import assert from "node:assert/strict";
import http from "node:http";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { chromium } from "playwright";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const CARD_FILE = "ai-task-chat-card.js";

let server;
let baseUrl;
let browser;

before(async () => {
  server = http.createServer((req, res) => {
    const pathname = decodeURIComponent(new URL(req.url, "http://x").pathname);
    if (pathname === "/") {
      res.setHeader("content-type", "text/html");
      res.end("<!doctype html><html><body></body></html>");
      return;
    }
    const file = path.join(root, pathname);
    if (file.startsWith(root) && fs.existsSync(file) && fs.statSync(file).isFile()) {
      res.setHeader("content-type", file.endsWith(".js") ? "text/javascript" : "text/plain");
      res.end(fs.readFileSync(file));
      return;
    }
    res.statusCode = 404;
    res.end();
  });
  await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
  baseUrl = `http://127.0.0.1:${server.address().port}`;
  // Prefer an installed Google Chrome; otherwise use Playwright's Chromium
  // (CI installs it with `npx playwright install chromium`).
  const candidates = [process.env.CHROME_PATH, "/usr/bin/google-chrome"].filter(Boolean);
  const executablePath = candidates.find((c) => fs.existsSync(c));
  browser = await chromium.launch(executablePath ? { executablePath } : {});
});

after(async () => {
  await browser?.close();
  await new Promise((resolve) => server.close(resolve));
});

async function loadCard() {
  const page = await browser.newPage();
  const errors = [];
  const warnings = [];
  page.on("pageerror", (e) => errors.push(e.message));
  page.on("console", (m) => {
    if (m.type() === "warning") warnings.push(m.text());
  });
  await page.goto(`${baseUrl}/`);
  await page.addScriptTag({ url: `${baseUrl}/${CARD_FILE}` });
  return { page, errors, warnings };
}

test("loads without errors and registers new tags and legacy aliases", async () => {
  const { page, errors } = await loadCard();
  const tags = await page.evaluate(() =>
    ["ai-task-chat-card", "ai-task-chat-card-editor", "grok-chat-card", "grok-chat-card-editor"].map(
      (t) => !!customElements.get(t),
    ),
  );
  assert.deepEqual(tags, [true, true, true, true]);
  assert.deepEqual(errors, []);
  await page.close();
});

test("the legacy tag renders the same card with a shadow root and the new editor", async () => {
  const { page, errors } = await loadCard();
  const result = await page.evaluate(() => {
    const out = {};
    const NewCard = customElements.get("ai-task-chat-card");
    for (const tag of ["ai-task-chat-card", "grok-chat-card"]) {
      const el = document.createElement(tag);
      document.body.appendChild(el);
      el.setConfig({ title: "Test" });
      out[tag] = {
        isNewCard: el instanceof NewCard,
        hasShadow: !!el.shadowRoot,
        rendered: el.shadowRoot ? el.shadowRoot.childElementCount > 0 : false,
        editor: customElements.get(tag).getConfigElement().localName,
        storageKey: el._userKey(),
      };
    }
    return out;
  });
  for (const tag of ["ai-task-chat-card", "grok-chat-card"]) {
    assert.equal(result[tag].isNewCard, true, tag);
    assert.equal(result[tag].hasShadow, true, tag);
    assert.equal(result[tag].rendered, true, tag);
    assert.equal(result[tag].editor, "ai-task-chat-card-editor", tag);
    // The history storage key must not change, otherwise saved chats are lost.
    assert.equal(result[tag].storageKey, "grok-haus:preferred:", tag);
  }
  assert.deepEqual(errors, []);
  await page.close();
});

test("the legacy tag logs one deprecation warning, the new tag none", async () => {
  const { page, warnings } = await loadCard();
  await page.evaluate(() => {
    document.body.appendChild(document.createElement("ai-task-chat-card"));
  });
  assert.equal(warnings.filter((w) => w.includes("deprecated")).length, 0);
  await page.evaluate(() => {
    document.body.appendChild(document.createElement("grok-chat-card"));
    document.body.appendChild(document.createElement("grok-chat-card"));
    document.body.appendChild(document.createElement("grok-chat-card-editor"));
  });
  const deprecated = warnings.filter((w) => w.includes("deprecated"));
  assert.equal(deprecated.length, 1);
  assert.match(deprecated[0], /"grok-chat-card" is deprecated/);
  assert.match(deprecated[0], /custom:ai-task-chat-card/);
  await page.close();
});

test("the card picker lists only the new type", async () => {
  const { page } = await loadCard();
  const cards = await page.evaluate(() => window.customCards.map((c) => [c.type, c.name]));
  assert.deepEqual(cards, [["ai-task-chat-card", "AI Task Chat Card"]]);
  await page.close();
});

test("the old file name is gone and hacs.json points to the new file", () => {
  const hacs = JSON.parse(fs.readFileSync(path.join(root, "hacs.json"), "utf8"));
  assert.equal(hacs.filename, CARD_FILE);
  assert.equal(hacs.name, "AI Task Chat Card");
  assert.ok(fs.existsSync(path.join(root, CARD_FILE)));
  assert.ok(!fs.existsSync(path.join(root, "grok-chat-card.js")));
});
