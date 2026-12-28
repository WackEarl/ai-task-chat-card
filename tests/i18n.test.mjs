// Interface language: English by default, German for a German Home Assistant,
// and default titles saved in either language still count as unnamed.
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
      res.end("<!doctype html><html><body style='margin:0'></body></html>");
      return;
    }
    const file = path.join(root, pathname);
    if (file.startsWith(root) && fs.existsSync(file) && fs.statSync(file).isFile()) {
      res.setHeader("content-type", "text/javascript; charset=utf-8");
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

// Boots the card against a fake hass with the given saved history.
async function boot(language, stored) {
  const page = await browser.newPage();
  await page.goto(`${baseUrl}/`);
  await page.addScriptTag({ url: `${baseUrl}/${CARD_FILE}` });
  await page.evaluate(async ({ language, stored }) => {
    const el = document.createElement("ai-task-chat-card");
    el.setConfig({ camera_entity: "camera.test" });
    document.body.appendChild(el);
    el.hass = { language, callWS: async (msg) => (msg.type === "frontend/get_user_data" ? { value: stored } : {}) };
    while (!el._ready) await new Promise((r) => setTimeout(r, 10));
  }, { language, stored });
  return page;
}

const texts = (page) =>
  page.evaluate(() => {
    const root = document.querySelector("ai-task-chat-card").shadowRoot;
    const ids = ["threads", "clear", "send", "mode-bild", "cam", "photolabel"];
    return [...ids.map((id) => root.getElementById(id).textContent), root.querySelector(".empty")?.textContent];
  });

test("the card is English by default", async () => {
  const page = await boot("fr", null);
  assert.deepEqual(await texts(page), [
    "New conversation", "Clear", "Send", "Image", "Camera", "Photo", "Nothing in this conversation yet.",
  ]);
  await page.close();
});

test("the card is German when Home Assistant is German", async () => {
  const page = await boot("de", null);
  assert.deepEqual(await texts(page), [
    "Neues Gespräch", "Leeren", "Senden", "Bild", "Kamera", "Foto", "Noch nichts in diesem Gespräch.",
  ]);
  await page.close();
});

test("a saved default title and status of the other language are recognised", async () => {
  const page = await boot("en", {
    activeId: "a",
    threads: [{ id: "a", title: "Neues Gespräch", messages: [{ role: "assistant", text: "schreibt…" }] }],
  });
  const result = await page.evaluate(() => {
    const el = document.querySelector("ai-task-chat-card");
    const before = {
      shown: el.shadowRoot.getElementById("threads").textContent,
      stored: el._thread.title,
      message: el._messages[0].text,
    };
    el._push("user", "Lights in the hall");
    return { ...before, renamed: el._thread.title };
  });
  assert.deepEqual(result, {
    shown: "New conversation",
    stored: "Neues Gespräch",
    message: "Cancelled.",
    renamed: "Lights in the hall",
  });
  await page.close();
});
