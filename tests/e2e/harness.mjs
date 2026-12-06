/**
 * Browser harness for the EatWhat E2E suite.
 *
 * Drives the installed Google Chrome (`channel: 'chrome'`) instead of a
 * Playwright-managed browser build, so the suite exercises the same engine the
 * user actually browses with and no browser download is required.
 *
 * Two behaviours Playwright gave us for free are reimplemented here, because
 * without them the suite becomes flaky:
 *   1. Assertions retry until a deadline instead of failing on first read.
 *   2. Element text is read only after the node exists.
 */
import puppeteer from "puppeteer-core";

export const BASE = process.env.EATWHAT_URL || "http://localhost:5174";

const DEFAULT_TIMEOUT = 5000;

export async function launch() {
  return puppeteer.launch({
    channel: "chrome",
    headless: true,
    args: ["--no-first-run", "--no-default-browser-check"],
  });
}

export async function newPage(browser, viewport = { width: 1280, height: 720 }) {
  const page = await browser.newPage();
  await page.setViewport(viewport);
  return page;
}

/** Poll `fn` until it returns something truthy, or fail with the last value. */
export async function until(
  fn,
  { timeout = DEFAULT_TIMEOUT, interval = 50, message = "condition" } = {},
) {
  const started = Date.now();
  let lastValue;
  let lastError;
  while (Date.now() - started < timeout) {
    try {
      const value = await fn();
      if (value) return value;
      lastValue = value;
    } catch (error) {
      lastError = error;
    }
    await new Promise((resolve) => setTimeout(resolve, interval));
  }
  const detail = lastError
    ? `last error: ${lastError.message}`
    : `last value: ${JSON.stringify(lastValue)}`;
  throw new Error(`timed out after ${timeout}ms waiting for ${message} (${detail})`);
}

async function texts(page, selector) {
  return page.$$eval(selector, (nodes) => nodes.map((node) => node.textContent?.trim() ?? ""));
}

/** Assert the trimmed text of the nth match equals `expected`. */
export async function expectText(page, selector, expected, index = 0, timeout = DEFAULT_TIMEOUT) {
  return until(async () => (await texts(page, selector))[index] === expected, {
    timeout,
    message: `${selector}[${index}] to be ${JSON.stringify(expected)}`,
  });
}

/** Assert the trimmed text of the nth match contains `expected`. */
export async function expectContains(
  page,
  selector,
  expected,
  index = 0,
  timeout = DEFAULT_TIMEOUT,
) {
  return until(async () => ((await texts(page, selector))[index] ?? "").includes(expected), {
    timeout,
    message: `${selector}[${index}] to contain ${JSON.stringify(expected)}`,
  });
}

/** Assert the element is attached, has a box, and is not hidden by CSS. */
export async function expectVisible(page, selector, timeout = DEFAULT_TIMEOUT) {
  return until(
    () =>
      page.$eval(selector, (node) => {
        const rect = node.getBoundingClientRect();
        const style = getComputedStyle(node);
        return (
          rect.width > 0 &&
          rect.height > 0 &&
          style.visibility !== "hidden" &&
          style.display !== "none" &&
          style.opacity !== "0"
        );
      }),
    { timeout, message: `${selector} to be visible` },
  );
}

/** Assert the nth match's class list matches `pattern`. */
export async function expectClass(page, selector, pattern, index = 0, timeout = DEFAULT_TIMEOUT) {
  return until(
    async () => {
      const classes = await page.$$eval(selector, (nodes) => nodes.map((node) => node.className));
      const value = classes[index];
      if (value === undefined) return false;
      return typeof pattern === "string"
        ? value.split(/\s+/).includes(pattern)
        : pattern.test(value);
    },
    { timeout, message: `${selector}[${index}] class to match ${pattern}` },
  );
}

export async function expectTitle(page, expected, timeout = DEFAULT_TIMEOUT) {
  return until(async () => (await page.title()) === expected, {
    timeout,
    message: `title to be ${JSON.stringify(expected)}`,
  });
}

export async function click(page, selector, index = 0, timeout = DEFAULT_TIMEOUT) {
  // Playwright's click auto-waits for the element; puppeteer's does not, and the
  // SPA mounts children a tick after `.app-root` becomes visible.
  const handle = await until(async () => (await page.$$(selector))[index] ?? null, {
    timeout,
    message: `${selector}[${index}] to exist`,
  });
  await handle.click();
}

/** Wait for the roll animation to finish (EatWhat-specific helper). */
export async function waitForRollToSettle(page, timeout = 10000) {
  await page.waitForFunction(
    () => {
      const label = document.querySelector(".btn-content");
      return label !== null && !label.textContent?.includes("抽取中");
    },
    { timeout },
  );
}
