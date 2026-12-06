/**
 * EatWhat smoke suite.
 *
 * Runs on the installed Google Chrome via puppeteer-core (see harness.mjs).
 * Test names and intent are unchanged from the previous Playwright suite so
 * regressions stay traceable across the migration.
 */
import { test, describe, before, after, beforeEach } from "node:test";
import assert from "node:assert/strict";

import {
  BASE,
  launch,
  newPage,
  click,
  until,
  expectText,
  expectContains,
  expectVisible,
  expectClass,
  expectTitle,
  waitForRollToSettle,
} from "./harness.mjs";

let browser;
let page;

async function boot() {
  await page.goto(BASE, { waitUntil: "domcontentloaded" });
  // Wait for Vue to mount
  await page.waitForSelector("#app", { visible: true, timeout: 15000 });
  // Wait for the pixel font / app root
  await page.waitForSelector(".app-root", { visible: true, timeout: 15000 });
}

describe("EatWhat Smoke Test", () => {
  before(async () => {
    browser = await launch();
  });

  after(async () => {
    await browser?.close();
  });

  beforeEach(async () => {
    page = await newPage(browser);
    await boot();
  });

  test("page loads with correct title and brand", async () => {
    await expectTitle(page, "今天吃什么 - EatWhat 随机食物抽取器");
    await expectText(page, ".brand-name", "EATWHAT");
  });

  test("hero subtitle is visible", async () => {
    await expectContains(page, ".hero-subtitle", "今天吃什么？随机抽取帮你决定");
  });

  test("tab switcher shows 吃什么 / 喝什么", async () => {
    await expectContains(page, ".tab-btn", "吃什么", 0);
    await expectContains(page, ".tab-btn", "喝什么", 1);
  });

  test("result display shows initial state", async () => {
    await expectContains(page, ".inline-text", "等待抽取中");
  });

  test('roll button shows "开始抽取" initially', async () => {
    await expectContains(page, ".btn-content", "开始抽取");
  });

  test("clicking roll triggers animation and shows result", async () => {
    await click(page, ".main-roll-btn");

    // Rolling state must be observable, not merely assumed
    await expectContains(page, ".btn-content", "抽取中");

    // Wait for roll to complete (max 15 rounds * 80ms + slowdown)
    await waitForRollToSettle(page);

    await expectContains(page, ".btn-content", "开始抽取");
  });

  test("switching tab from 吃什么 to 喝什么", async () => {
    await click(page, ".tab-btn", 1);
    await expectClass(page, ".tab-btn", /is-active/, 1);
  });

  test("history list shows entries after rolling", async () => {
    await click(page, ".main-roll-btn");
    await waitForRollToSettle(page);

    const count = await until(
      async () => {
        const value = await page.$eval(
          '[aria-label="抽取总次数"]',
          (node) => node.textContent?.trim() ?? "",
        );
        const parsed = Number.parseInt(value, 10);
        return Number.isFinite(parsed) && parsed >= 1 ? parsed : 0;
      },
      { message: "history count to reach at least 1" },
    );
    assert.ok(count >= 1, `expected history count >= 1, got ${count}`);
  });

  test("sound toggle button exists and is clickable", async () => {
    await expectVisible(page, ".icon-btn");
    await click(page, ".icon-btn");
    // Should not crash
    await expectVisible(page, ".icon-btn");
  });

  test("footer is visible with NoPress link", async () => {
    await expectVisible(page, ".app-footer");
    await expectContains(page, ".footer-link", "NoPress");
  });

  test("layout does not shift after rolling", async () => {
    const beforeLayout = await page.evaluate(() => {
      const root = document.querySelector(".app-root");
      return root ? root.getBoundingClientRect().width : 0;
    });

    await click(page, ".main-roll-btn");
    await waitForRollToSettle(page);

    const afterLayout = await page.evaluate(() => {
      const root = document.querySelector(".app-root");
      return root ? root.getBoundingClientRect().width : 0;
    });

    assert.equal(afterLayout, beforeLayout, "app-root width shifted by rolling");
  });

  test("clear history button works", async () => {
    await click(page, ".main-roll-btn");
    await waitForRollToSettle(page);

    await click(page, ".clear-btn");

    await expectContains(page, ".empty-state", "暂无抽取记录");
  });
});
