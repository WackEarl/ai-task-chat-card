// Accessibility regression tests for the chat card:
// B1: interactive controls are at least 44x44 CSS px (touch target size).
// B2: the message input has an explicit accessible name (aria-label).
import { test, before, after } from "node:test";
import assert from "node:assert/strict";
import http from "node:http";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { chromium } from "playwright";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const CARD_FILE = "ai-task-chat-card.js";
const MIN_TARGET = 44;

let server;
let baseUrl;
let browser;

before(async () => {
  server = http.createServer((req, res) => {
    const pathname = decodeURIComponent(new URL(req.url, "http://x").pathname);
    if (pathname === "/") {
      res.setHeader("content-type", "text/html");
      res.end("<!doctype html><html><body style='margin:0'></body></html>");
      return;
    }
    const file = path.join(root, pathname);
    if (file.startsWith(root) && fs.existsSync(file) && fs.statSync(file).isFile()) {
      res.setHeader("content-type", "text/javascript");
      res.end(fs.readFileSync(file));
      return;
    }
    res.statusCode = 404;
    res.end();
  });
  await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
  baseUrl = `http://127.0.0.1:${server.address().port}`;
  const candidates = [process.env.CHROME_PATH, "/usr/bin/google-chrome"].filter(Boolean);
  const executablePath = candidates.find((c) => fs.existsSync(c));
  browser = await chromium.launch(executablePath ? { executablePath } : {});
});

after(async () => {
  await browser?.close();
  await new Promise((resolve) => server.close(resolve));
});

// Loads the card with every control visible: thread selector, stop button,
// an open thread list with entries, and the camera button.
async function openCard(width) {
  const page = await browser.newPage({ viewport: { width, height: 1000 } });
  await page.goto(`${baseUrl}/`);
  await page.addScriptTag({ url: `${baseUrl}/${CARD_FILE}` });
  await page.evaluate(() => {
    const el = document.createElement("ai-task-chat-card");
    el.setConfig({ title: "Test", camera_entity: "camera.test" });
    document.body.appendChild(el);
    el._ready = true;
    el._busy = true; // reveals the stop button
    el._listOpen = true;
    el._store = {};
    el._threads = () => [
      { id: "a", title: "One", updated: Date.now() },
      { id: "b", title: "Two", updated: Date.now() },
    ];
    el._paint();
    el._fillList();
  });
  return page;
}

async function controlSizes(page) {
  return page.evaluate(() => {
    const el = document.querySelector("ai-task-chat-card");
    return [...el.shadowRoot.querySelectorAll("button, label.filebtn, input[type=text]")]
      .filter((c) => !c.hidden && c.getClientRects().length > 0)
      .map((c) => {
        const r = c.getBoundingClientRect();
        let name = c.id;
        if (!name && c.classList.contains("filebtn")) name = "filebtn";
        if (!name && c.classList.contains("pick")) name = "pick";
        if (!name && c.parentElement?.classList.contains("trow")) name = "delete";
        if (!name && c.parentElement?.id === "threadlist") name = "new-thread";
        if (!name) name = c.tagName.toLowerCase();
        return { name, width: r.width, height: r.height };
      });
  });
}

for (const width of [390, 1280]) {
  test(`all interactive controls are at least ${MIN_TARGET}x${MIN_TARGET} px at ${width} px viewport`, async () => {
    const page = await openCard(width);
    const sizes = await controlSizes(page);
    const names = sizes.map((s) => s.name);
    for (const expected of ["threads", "stop", "clear", "new-thread", "pick", "delete", "q", "send", "mode-chat", "mode-bild", "cam", "filebtn"]) {
      assert.ok(names.includes(expected), `control "${expected}" is measured`);
    }
    const tooSmall = sizes
      .filter((s) => s.width < MIN_TARGET || s.height < MIN_TARGET)
      .map((s) => `${s.name}: ${s.width.toFixed(1)}x${s.height.toFixed(1)}`);
    assert.deepEqual(tooSmall, []);
    await page.close();
  });
}

test("the card does not overflow horizontally on a narrow viewport", async () => {
  const page = await openCard(390);
  const overflow = await page.evaluate(() => {
    const el = document.querySelector("ai-task-chat-card");
    const card = el.shadowRoot.querySelector("ha-card");
    return card.scrollWidth - card.clientWidth;
  });
  assert.ok(overflow <= 0, `horizontal overflow: ${overflow}px`);
  await page.close();
});

test("the message input has an explicit aria-label that follows the compose mode", async () => {
  const page = await openCard(390);
  const read = () =>
    page.evaluate(() => {
      const input = document.querySelector("ai-task-chat-card").shadowRoot.getElementById("q");
      return input.getAttribute("aria-label");
    });
  assert.equal(await read(), "Message");
  await page.evaluate(() => {
    const el = document.querySelector("ai-task-chat-card");
    el._busy = false;
    el._setCompose("bild");
  });
  assert.equal(await read(), "What should the picture show");
  await page.evaluate(() => {
    document.querySelector("ai-task-chat-card")._setCompose("chat");
  });
  assert.equal(await read(), "Message");
  await page.close();
});
