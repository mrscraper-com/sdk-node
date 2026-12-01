import assert from "node:assert/strict";
import { request } from "../dist/api.js";
import { afterEach, test } from "node:test";
import {
  scrapeHtml,
  scrapeMarkdown,
  getScreenshot,
  scrapeJson,
  scrapeBrand,
  webSearch,
  MrScraperError,
} from "../dist/index.js";
const originalFetch = globalThis.fetch;
afterEach(() => {
  globalThis.fetch = originalFetch;
});
const options = { token: "test-token" };
const pageServices = [scrapeHtml, scrapeMarkdown, getScreenshot, scrapeJson];
const invalidPageOptions = [
  { timeout: 0 },
  { timeout: 331 },
  { timeout: 1.5 },
  { maxRetries: -1 },
  { maxRetries: 1.5 },
  { maxAge: -1 },
  { maxAge: 604800001 },
  { maxAge: 1.5 },
  { geoCode: "usa" },
  { geoCode: "" },
  { waitForSelector: " " },
  { waitForSelector: "a".repeat(501) },
  { tokenCap: 0 },
  { tokenCap: -1 },
  { tokenCap: 1.5 },
  { tokenCap: "20" },
  { tokenCap: true },
  { tokenCap: null },
  { tokenCap: Number.NaN },
  { tokenCap: Number.POSITIVE_INFINITY },
];
// JSON.stringify would print NaN and Infinity as null in test names.
const label = (value) =>
  JSON.stringify(value, (_, item) =>
    typeof item === "number" && !Number.isFinite(item) ? String(item) : item,
  );
for (const [fn, extra] of [
  ...pageServices.flatMap((fn) =>
    invalidPageOptions.map((options) => [fn, options]),
  ),
  ...[scrapeHtml, scrapeMarkdown, scrapeJson].flatMap((fn) => [
    [fn, { browserRendering: "true" }],
    [fn, { browserRendering: "true", waitForSelector: "body" }],
    [fn, { blockResources: 1 }],
  ]),
  ...[scrapeHtml, scrapeMarkdown, getScreenshot].flatMap((fn) =>
    ["", " ", "\t\n", 1, true, null, ["cookie_name=value"]].map((cookies) => [
      fn,
      { cookies },
    ]),
  ),
  ...[
    "full",
    "top",
    "1280x800",
    "1920x1080-75",
    "true",
    "false",
    "",
    1,
    0,
  ].map((screenshot) => [scrapeHtml, { screenshot }]),
  ...[
    false,
    true,
    null,
    "",
    "FULL",
    "bottom",
    "99x800",
    "1280x3841",
    "12345x800",
    "1280x800-24",
    "1280x800-301",
    "1280x800-",
    1280,
  ].map((screenshot) => [getScreenshot, { screenshot }]),
  [scrapeJson, { prompt: " " }],
  [scrapeJson, { html: "true" }],
  [scrapeJson, { screenshot: "full" }],
])
  test(`${fn.name} rejects invalid ${label(extra).slice(0, 60)}`, async () => {
    globalThis.fetch = () => {
      throw Error("must not send");
    };
    await assert.rejects(
      fn("https://example.com", { ...options, ...extra }),
      (error) => !(error instanceof MrScraperError),
    );
  });
for (const [query, extra] of [
  [" ", {}],
  ["a".repeat(1001), {}],
  ["ok", { numResults: 9 }],
  ["ok", { numResults: 101 }],
  ["ok", { numResults: 10.5 }],
  ["ok", { country: "usa" }],
  ["ok", { country: "" }],
])
  test(`rejects search ${query.slice(0, 5)} ${JSON.stringify(extra)}`, async () => {
    let sent = false;
    globalThis.fetch = () => {
      sent = true;
    };
    await assert.rejects(webSearch(query, { ...options, ...extra }));
    assert.equal(sent, false);
  });
for (const fn of [
  scrapeHtml,
  scrapeMarkdown,
  getScreenshot,
  scrapeJson,
  scrapeBrand,
])
  test(`${fn.name} rejects non-web URLs`, async () => {
    await assert.rejects(fn("file:///tmp/file", options), /HTTP/);
  });
test("parses JSON, text and binary without changing data", async () => {
  for (const [type, body, expected] of [
    ["application/json", '{"ok":true}', { ok: true }],
    ["text/html", "<html>test</html>", "<html>test</html>"],
    ["image/png", Buffer.from([0, 255, 128]), Buffer.from([0, 255, 128])],
  ]) {
    globalThis.fetch = async () =>
      new Response(body, { headers: { "content-type": type } });
    assert.deepEqual(
      (await getScreenshot("https://example.com", options)).data,
      expected,
    );
  }
});
test("HTTP errors have a status and redact credentials", async () => {
  globalThis.fetch = async () =>
    new Response("bad test-token", { status: 429 });
  await assert.rejects(
    scrapeHtml("https://example.com", options),
    (e) => e.status === 429 && !e.message.includes("test-token"),
  );
  globalThis.fetch = async () => new Response("bad", { status: 401 });
  await assert.rejects(
    scrapeHtml("https://example.com", options),
    (e) => e.status === 401,
  );
});
test("errors redact cookies like the API token", async () => {
  const cookies = { ...options, cookies: "cookie_name=value" };
  const hidden = (e) =>
    !e.message.includes("cookie_name=value") &&
    !e.message.includes("cookie_name%3Dvalue") &&
    !e.message.includes("test-token") &&
    e.message.includes("[REDACTED]");
  for (const fn of [scrapeHtml, scrapeMarkdown, getScreenshot]) {
    globalThis.fetch = async (url) =>
      new Response(`bad ${url} cookie_name=value test-token`, { status: 400 });
    await assert.rejects(
      fn("https://example.com", cookies),
      (e) => e instanceof MrScraperError && e.status === 400 && hidden(e),
    );
    globalThis.fetch = async (url) => {
      throw new Error(`failed ${url} cookie_name=value`);
    };
    await assert.rejects(
      fn("https://example.com", cookies),
      (e) => e instanceof MrScraperError && hidden(e),
    );
  }
});
test("errors redact cookies and token query values in any encoding", async () => {
  const cookies = { ...options, cookies: "cookie_name=value; theme=dark" };
  // Other encoders echo the query with %20 for spaces or with lowercase hex.
  for (const echoed of [
    "cookie_name%3Dvalue%3B%20theme%3Ddark",
    "cookie_name%3dvalue%3b+theme%3ddark",
    "cookie_name%3dvalue%3b%20theme%3ddark",
  ]) {
    globalThis.fetch = async () =>
      new Response(`bad ?tokenCap=20&cookies=${echoed}&token=test%2Dtoken`, {
        status: 400,
      });
    await assert.rejects(scrapeHtml("https://example.com", cookies), {
      name: "MrScraperError",
      status: 400,
      message: "bad ?tokenCap=20&cookies=[REDACTED]&token=[REDACTED]",
    });
  }
  // Without the query field name, both URL encodings of the value still match.
  globalThis.fetch = async () =>
    new Response(
      "bad cookie_name%3Dvalue%3B%20theme%3Ddark or cookie_name%3Dvalue%3B+theme%3Ddark",
      { status: 400 },
    );
  await assert.rejects(scrapeHtml("https://example.com", cookies), {
    message: "bad [REDACTED] or [REDACTED]",
  });
});
test("errors redact every secret in one pass, longest first", async () => {
  // A short cookies value never rewrites the token's [REDACTED] marker.
  globalThis.fetch = async () =>
    new Response("bad token test-token", { status: 400 });
  await assert.rejects(
    scrapeHtml("https://example.com", { ...options, cookies: "D" }),
    { message: "bad token [REDACTED]" },
  );
  // Cookies that contain the token are redacted whole.
  globalThis.fetch = async () =>
    new Response("bad cookie cookie_name=test-token", { status: 400 });
  await assert.rejects(
    scrapeHtml("https://example.com", {
      ...options,
      cookies: "cookie_name=test-token",
    }),
    { message: "bad cookie [REDACTED]" },
  );
});
test("errors redact a padded MRSCRAPER_API_TOKEN", async () => {
  const saved = process.env.MRSCRAPER_API_TOKEN;
  process.env.MRSCRAPER_API_TOKEN = " test-token\n";
  // fetch trims header values, so the server receives and may echo the bare token.
  globalThis.fetch = async (_, init) =>
    new Response(
      `invalid token ${new Headers(init.headers).get("x-api-token")} (${encodeURIComponent(process.env.MRSCRAPER_API_TOKEN)})`,
      { status: 403 },
    );
  try {
    await assert.rejects(scrapeHtml("https://example.com"), {
      status: 403,
      message: "invalid token [REDACTED] ([REDACTED])",
    });
  } finally {
    if (saved === undefined) delete process.env.MRSCRAPER_API_TOKEN;
    else process.env.MRSCRAPER_API_TOKEN = saved;
  }
});
test("abort deadline becomes a safe SDK failure", async () => {
  globalThis.fetch = async (_, init) =>
    new Promise((_, reject) =>
      init.signal.addEventListener("abort", () =>
        reject(new Error("aborted test-token")),
      ),
    );
  await assert.rejects(
    request("GET", "https://example.com", undefined, {}, 0.01, options.token),
    (e) => e instanceof MrScraperError && !e.message.includes("test-token"),
  );
});
