import {
  status,
  scrapeHtml,
  scrapeMarkdown,
  getScreenshot,
  scrapeBrand,
  scrapeJson,
  webSearch,
} from "../src/index.js";
import type {
  MrScraperResponse,
  PageData,
  ScreenshotArea,
  WebSearchResponse,
} from "../src/index.js";
const a: Promise<MrScraperResponse<unknown>> = status();
const h: Promise<MrScraperResponse<PageData>> = scrapeHtml(
  "https://example.com",
  {
    browserRendering: false,
    timeout: 330,
    warmStart: true,
    blockResources: true,
    waitForSelector: "body",
    geoCode: "gb",
    maxAge: 86400000,
    maxRetries: 0,
    screenshot: true,
    tokenCap: 20,
    cookies: "cookie_name=value",
  },
);
const w: Promise<MrScraperResponse<WebSearchResponse>> = webSearch("test", {
  country: "us",
  numResults: 20,
});
void [a, h, w];
void scrapeHtml("https://example.com", { screenshot: false });
void scrapeMarkdown("https://example.com", {
  maxAge: 0,
  tokenCap: 20,
  cookies: "cookie_name=value",
});
void getScreenshot("https://example.com", {
  waitForSelector: "#results",
  geoCode: "de",
  tokenCap: 20,
  cookies: "cookie_name=value",
});
void scrapeBrand("https://example.com");
void scrapeJson<{ title: string }>("https://example.com", {
  prompt: "Extract title",
  html: false,
  screenshot: true,
  warmStart: true,
  blockResources: true,
  waitForSelector: "body",
  tokenCap: 20,
});
// @ts-expect-error Scrape HTML screenshots are a boolean
void scrapeHtml("https://example.com", { screenshot: "full" });
// @ts-expect-error Scrape HTML screenshots are a boolean
void scrapeHtml("https://example.com", { screenshot: "top" });
// @ts-expect-error Scrape HTML screenshots are a boolean
void scrapeHtml("https://example.com", { screenshot: "1920x1080-75" });
// @ts-expect-error tokenCap is a number
void scrapeHtml("https://example.com", { tokenCap: "20" });
// @ts-expect-error cookies are a string
void scrapeMarkdown("https://example.com", { cookies: 1 });
// @ts-expect-error Scrape JSON does not accept cookies
void scrapeJson("https://example.com", { cookies: "cookie_name=value" });
// @ts-expect-error brand accepts only the URL and authentication
void scrapeBrand("https://example.com", { tokenCap: 20 });
// @ts-expect-error brand accepts only the URL and authentication
void scrapeBrand("https://example.com", { cookies: "cookie_name=value" });
// @ts-expect-error search does not accept a token cap
void webSearch("test", { tokenCap: 20 });
// @ts-expect-error search does not accept cookies
void webSearch("test", { cookies: "cookie_name=value" });
// @ts-expect-error status accepts only authentication
void status({ tokenCap: 20 });
// @ts-expect-error status accepts only authentication
void status({ cookies: "cookie_name=value" });
// @ts-expect-error Scrape JSON screenshots are a boolean
void scrapeJson("https://example.com", { screenshot: "full" });
void getScreenshot("https://example.com", { screenshot: "full" });
void getScreenshot("https://example.com", { screenshot: "top" });
void getScreenshot("https://example.com", { screenshot: "1280x800" });
void getScreenshot("https://example.com", { screenshot: "1920x1080-75" });
const areas: ScreenshotArea[] = ["full", "top", "1280x800", "1920x1080-75"];
void areas;
// @ts-expect-error Get screenshot has no false area
void getScreenshot("https://example.com", { screenshot: false });
// @ts-expect-error Get screenshot takes an area, not a boolean
void getScreenshot("https://example.com", { screenshot: true });
// @ts-expect-error the area is full, top, or WIDTHxHEIGHT
void getScreenshot("https://example.com", { screenshot: "bottom" });
// @ts-expect-error Get screenshot always renders in a browser
void getScreenshot("https://example.com", { browserRendering: false });
// @ts-expect-error Get screenshot has no warm start
void getScreenshot("https://example.com", { warmStart: true });
// @ts-expect-error Markdown has no HTML option
void scrapeMarkdown("https://example.com", { html: true });
// @ts-expect-error action is not a documented Scraper API field
void scrapeHtml("https://example.com", { action: "analytics" });
// @ts-expect-error action is not a documented Scraper API field
void scrapeMarkdown("https://example.com", { action: "analytics" });
// @ts-expect-error action is not a documented Scraper API field
void getScreenshot("https://example.com", { action: "analytics" });
// @ts-expect-error action is not a documented Scraper API field
void scrapeJson("https://example.com", { action: "analytics" });
// @ts-expect-error super is not a documented Scraper API field
void scrapeHtml("https://example.com", { super: true });
// @ts-expect-error waitUntil is not a documented Scraper API field
void scrapeHtml("https://example.com", { waitUntil: "load" });
// @ts-expect-error proxyCountry is not a documented Scraper API field
void scrapeHtml("https://example.com", { proxyCountry: "us" });
// @ts-expect-error proxy is not a documented Scraper API field
void scrapeMarkdown("https://example.com", { proxy: "http://proxy" });
// @ts-expect-error returnCookie is not a documented Scraper API field
void scrapeHtml("https://example.com", { returnCookie: true });
// @ts-expect-error camelCase options
void webSearch("test", { num_results: 10 });
// @ts-expect-error results are always saved; saveResult is not an option
void scrapeHtml("https://example.com", { saveResult: false });
// @ts-expect-error results are always saved; saveResult is not an option
void scrapeJson("https://example.com", { saveResult: false });
// @ts-expect-error brand does not save results
void scrapeBrand("https://example.com", { saveResult: true });
// @ts-expect-error brand has no cache age
void scrapeBrand("https://example.com", { maxAge: 0 });
// @ts-expect-error brand sends bundle=none
void scrapeBrand("https://example.com", { bundle: "full" });
// @ts-expect-error brand accepts only the URL and authentication
void scrapeBrand("https://example.com", { timeout: 120 });
// @ts-expect-error brand accepts only the URL and authentication
void scrapeBrand("https://example.com", { warmStart: true });
// @ts-expect-error brand accepts only the URL and authentication
void scrapeBrand("https://example.com", { geoCode: "gb" });

// @ts-expect-error status has no service timeout option
void status({ timeout: 30 });
// @ts-expect-error search transport deadline is fixed
void webSearch("test", { timeout: 120 });
// @ts-expect-error use the CLI's camelCase field names
void scrapeHtml("https://example.com", { superMode: true });

void scrapeHtml("https://example.com", { warmStart: true });
void scrapeMarkdown("https://example.com", { warmStart: false });
// @ts-expect-error warmStart is strictly boolean
void scrapeHtml("https://example.com", { warmStart: "true" });
// @ts-expect-error maxAge is a number of milliseconds
void scrapeHtml("https://example.com", { maxAge: "1d" });
