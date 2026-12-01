# MrScraper Node SDK

![MrScraper](./mrscraper.jpeg)

An async JavaScript and TypeScript SDK for the seven MrScraper services.

## Overview

Seven services share the same descriptions, parameter meanings, and defaults across the CLI, SDKs, and integrations. Names, types, authentication, and code examples follow each surface's conventions. See the [API Reference](https://docs.mrscraper.com/docs/api/overview).

| Service                             | Public name      | Description                                                                                                                      |
| ----------------------------------- | ---------------- | -------------------------------------------------------------------------------------------------------------------------------- |
| [Status](#status)                   | `status`         | Return the raw account status API response without summarizing, redacting body fields, or adding calculated fields.              |
| [Scrape HTML](#scrape-html)         | `scrapeHtml`     | Retrieve the raw HTML of a page. Browser rendering is optional.                                                                  |
| [Scrape Markdown](#scrape-markdown) | `scrapeMarkdown` | Retrieve a page as clean Markdown. Browser rendering is optional.                                                                |
| [Get screenshot](#get-screenshot)   | `getScreenshot`  | Capture a base64 PNG screenshot of the full page, the first viewport, or a custom viewport. Browser rendering is always enabled. |
| [Scrape brand](#scrape-brand)       | `scrapeBrand`    | Extract a website's colors, typography, logos, and social links as JSON.                                                         |
| [Scrape JSON](#scrape-json)         | `scrapeJson`     | Extract structured JSON from a page using a natural-language prompt.                                                             |
| [Web search](#web-search)           | `webSearch`      | Search the web and return ranked results with titles, URLs, descriptions, and sources.                                           |

## Installation

Requires Node.js 18 or newer. Examples use ES modules; save executable examples as `.mjs` files or set `"type": "module"` in your package.

```bash
npm install @mrscraper/sdk
```

## Authentication

Obtain an API key from [the MrScraper app](https://app.mrscraper.com/api-tokens). API key used to authenticate the request.

```bash
export MRSCRAPER_API_TOKEN="YOUR_TOKEN"
```

Each function accepts an optional `token: string` in its options. Precedence is a nonempty explicit token, `MRSCRAPER_API_TOKEN`, then `MRSCRAPER_API_KEY`. Credentials are sent in headers, never in the request URL.

## Quickstart

```js
import { scrapeHtml } from "@mrscraper/sdk";

const result = await scrapeHtml("https://example.com", {
  browserRendering: true,
  warmStart: true,
  waitForSelector: "body",
  timeout: 120,
  tokenCap: 20,
  cookies: "cookie_name=value",
});
console.log(result.data);
```

Examples use `example.com` as the sample target. Replace it for your use case. Live scraping and search calls consume account quota.

Response examples show selected keys and types observed in live API responses. Values are placeholders; page content, base64 images, and arrays are abbreviated. Actual responses may contain additional fields.

## Shared parameters

### Page controls

HTML, Markdown, screenshots, and JSON extraction share `url`, `timeout`, `waitForSelector`, `geoCode`, `maxAge`, `maxRetries`, and `tokenCap` (using the naming style shown below). Defaults are a 300-second timeout (up to 330) and a `maxAge` of 0 milliseconds, which always scrapes fresh; `maxAge` accepts up to 604800000 (7 days). `geoCode`, `maxRetries`, and `tokenCap` are omitted unless set, so the API loads the page from the United States with no retry or token limit; when set, `tokenCap` must be an integer of at least 1. HTML, Markdown, and screenshots also accept `cookies`, which is omitted unless set. Its value is trimmed, must not be blank, and is sent as the last query field; requests with cookies skip the result cache. Treat cookie values as credentials: they travel in the request URL, so tools that log request URLs record them. Results are always saved to the dashboard (`saveResult=true`). Exact types, defaults, and standard descriptions appear in each service table.

### Loading controls

HTML, Markdown, and JSON extraction also accept `browserRendering`, `warmStart`, and `blockResources`. `browserRendering` is omitted unless set: the API loads the page without a browser first and switches to one if the request is blocked, while `true` enables the browser and `false` disables it unless required. Setting `waitForSelector` always sends `browserRendering=true`, even if `false` was selected, because a selector needs a rendered page. Screenshots always render in a browser: Get screenshot sends `browserRendering=true`, and so does Scrape HTML when `screenshot` is `true`.

### Fixed request fields

Each service adds its documented fixed fields automatically, so they are not service parameters: `html=true` and `markdown=false` for HTML (plus `browserRendering=true` when `screenshot=true`), `markdown=true`, `html=false`, and `screenshot=false` for Markdown, `browserRendering=true`, `html=false`, and `markdown=false` for screenshots, `action=brand-scraping` and `bundle=none` for brand, `agent=general` for JSON extraction, and `action=websearch` for search. HTML, Markdown, screenshots, and JSON extraction also always send `saveResult=true`; `tokenCap` is optional and sent only when set.

## Service reference

### Status

#### Description

Return the raw account status API response without summarizing, redacting body fields, or adding calculated fields.

#### Parameters

This service takes no service parameters. Authentication is configured separately.

The HTTP deadline is fixed at 600 seconds. It is not a service parameter.

#### Example

```js
import { status } from "@mrscraper/sdk";

const result = await status();
console.log(result.data);
```

#### Response

The API body contains message and data. Account details remain nested in data, including subscriptionItem and scraperAllowance. The response envelope therefore exposes account details at data.data. Sensitive response headers are removed.

**Success response**

```json
{
  "status_code": 200,
  "data": {
    "message": "Example response",
    "data": {
      "id": "ACCOUNT_ID",
      "tokenLimit": 100000,
      "tokenUsage": 2500,
      "stripeStatus": "active",
      "user": {
        "name": "Example user",
        "email": "user@example.com",
        "isVerified": true
      },
      "subscriptionItem": {
        "name": "Example plan",
        "tokenLimit": 100000
      },
      "scraperAllowance": {
        "remaining": 97500,
        "plans": [
          {
            "remaining": 97500
          }
        ]
      }
    }
  },
  "headers": {
    "content-type": "application/json; charset=utf-8"
  }
}
```

### Scrape HTML

#### Description

Retrieve the raw HTML of a page. Browser rendering is optional.

#### Parameters

| Parameter          | HTTP field         | Type             | Default  | Description                                                                                                                                                                                                                                                                                                                                            |
| ------------------ | ------------------ | ---------------- | -------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `url`              | `url`              | string           | Required | Absolute HTTP or HTTPS URL of the page to process.                                                                                                                                                                                                                                                                                                     |
| `browserRendering` | `browserRendering` | boolean          | Omitted  | Whether to load the page in a browser: true enables it, false disables it unless required. Omit to try without a browser first and switch automatically if blocked. waitForSelector forces true.                                                                                                                                                       |
| `timeout`          | `timeout`          | number (integer) | `300`    | Maximum seconds to wait for the page to fully load before the request times out. Increase for slow or complex pages.                                                                                                                                                                                                                                   |
| `warmStart`        | `warmStart`        | boolean          | `false`  | Warm up session before going directly to the target URL.                                                                                                                                                                                                                                                                                               |
| `blockResources`   | `blockResources`   | boolean          | `false`  | Block images, fonts, and stylesheets from loading. Speeds up scraping and reduces bandwidth usage.                                                                                                                                                                                                                                                     |
| `waitForSelector`  | `waitForSelector`  | string           | Omitted  | Pause until a specific CSS selector or text appears on the page. Useful for content that loads asynchronously after the initial page load. Requires a rendered page. Setting this parameter automatically forces browserRendering to true.                                                                                                             |
| `geoCode`          | `geoCode`          | string           | Omitted  | Two-letter country code to load the page from, sent in lowercase.                                                                                                                                                                                                                                                                                      |
| `maxAge`           | `maxAge`           | number (integer) | `0`      | Return a cached result of the same request when it is newer than the selected age. Set to 0 to always fetch fresh results. A cached result costs the same tokens as the original scrape.                                                                                                                                                               |
| `maxRetries`       | `maxRetries`       | number (integer) | Omitted  | Maximum number of retries, as a non-negative integer. Omit this parameter for no limit.                                                                                                                                                                                                                                                                |
| `screenshot`       | `screenshot`       | boolean          | `false`  | Capture a screenshot too (forces browser rendering). Set to true to include a screenshot, or false (default) for none.                                                                                                                                                                                                                                 |
| `tokenCap`         | `tokenCap`         | number (integer) | Omitted  | Maximum total tokens the scrape and its retries can use. Automatic retries are bounded by this cap, so the total tokens for a single run stay at or below the value you set. Omit for no limit.                                                                                                                                                        |
| `cookies`          | `cookies`          | string           | Omitted  | Cookies to send to the target site, as name=value pairs separated by semicolons (URL-encoded), for pages behind a login session. The gateway sends them as the Cookie header and never forwards the parameter itself. A standard Cookie request header works too; this parameter wins when both are sent. Requests with cookies skip the result cache. |

The request uses `html=true`, `markdown=false`, and `saveResult=true`. `screenshot` defaults to `false`; setting it to `true` also sends `browserRendering=true`, because a screenshot needs a rendered page, and the response becomes JSON with `html` and `screenshot`. `tokenCap` and `cookies` are sent only when set.

#### Example

```js
import { scrapeHtml } from "@mrscraper/sdk";

const result = await scrapeHtml("https://example.com", {
  browserRendering: true,
  warmStart: true,
  waitForSelector: "body",
  timeout: 120,
  tokenCap: 20,
  cookies: "cookie_name=value",
});
console.log(result.data);
```

#### Response

The response body is HTML text. With a screenshot, the API returns JSON containing html and a base64 screenshot.

**Default HTML text**

```json
{
  "status_code": 200,
  "data": "<html><body>Example page content...</body></html>",
  "headers": {
    "content-type": "text/html; charset=utf-8"
  }
}
```

**With a screenshot**

```json
{
  "status_code": 200,
  "data": {
    "html": "<html>...</html>",
    "screenshot": "BASE64_IMAGE_DATA"
  },
  "headers": {
    "content-type": "application/json; charset=utf-8"
  }
}
```

### Scrape Markdown

#### Description

Retrieve a page as clean Markdown. Browser rendering is optional.

#### Parameters

| Parameter          | HTTP field         | Type             | Default  | Description                                                                                                                                                                                                                                                                                                                                            |
| ------------------ | ------------------ | ---------------- | -------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `url`              | `url`              | string           | Required | Absolute HTTP or HTTPS URL of the page to process.                                                                                                                                                                                                                                                                                                     |
| `browserRendering` | `browserRendering` | boolean          | Omitted  | Whether to load the page in a browser: true enables it, false disables it unless required. Omit to try without a browser first and switch automatically if blocked. waitForSelector forces true.                                                                                                                                                       |
| `timeout`          | `timeout`          | number (integer) | `300`    | Maximum seconds to wait for the page to fully load before the request times out. Increase for slow or complex pages.                                                                                                                                                                                                                                   |
| `warmStart`        | `warmStart`        | boolean          | `false`  | Warm up session before going directly to the target URL.                                                                                                                                                                                                                                                                                               |
| `blockResources`   | `blockResources`   | boolean          | `false`  | Block images, fonts, and stylesheets from loading. Speeds up scraping and reduces bandwidth usage.                                                                                                                                                                                                                                                     |
| `waitForSelector`  | `waitForSelector`  | string           | Omitted  | Pause until a specific CSS selector or text appears on the page. Useful for content that loads asynchronously after the initial page load. Requires a rendered page. Setting this parameter automatically forces browserRendering to true.                                                                                                             |
| `geoCode`          | `geoCode`          | string           | Omitted  | Two-letter country code to load the page from, sent in lowercase.                                                                                                                                                                                                                                                                                      |
| `maxAge`           | `maxAge`           | number (integer) | `0`      | Return a cached result of the same request when it is newer than the selected age. Set to 0 to always fetch fresh results. A cached result costs the same tokens as the original scrape.                                                                                                                                                               |
| `maxRetries`       | `maxRetries`       | number (integer) | Omitted  | Maximum number of retries, as a non-negative integer. Omit this parameter for no limit.                                                                                                                                                                                                                                                                |
| `tokenCap`         | `tokenCap`         | number (integer) | Omitted  | Maximum total tokens the scrape and its retries can use. Automatic retries are bounded by this cap, so the total tokens for a single run stay at or below the value you set. Omit for no limit.                                                                                                                                                        |
| `cookies`          | `cookies`          | string           | Omitted  | Cookies to send to the target site, as name=value pairs separated by semicolons (URL-encoded), for pages behind a login session. The gateway sends them as the Cookie header and never forwards the parameter itself. A standard Cookie request header works too; this parameter wins when both are sent. Requests with cookies skip the result cache. |

The request uses `markdown=true`, `html=false`, `screenshot=false`, and `saveResult=true`. `tokenCap` and `cookies` are sent only when set.

#### Example

```js
import { scrapeMarkdown } from "@mrscraper/sdk";

const result = await scrapeMarkdown("https://example.com", {
  warmStart: true,
  maxAge: 86400000,
  tokenCap: 20,
  cookies: "cookie_name=value",
});
console.log(result.data);
```

#### Response

The response body is Markdown text.

**Default Markdown text**

```json
{
  "status_code": 200,
  "data": "# Example page\n\nExample Markdown content...",
  "headers": {
    "content-type": "text/markdown; charset=utf-8"
  }
}
```

### Get screenshot

#### Description

Capture a base64 PNG screenshot of the full page, the first viewport, or a custom viewport. Browser rendering is always enabled.

#### Parameters

| Parameter         | HTTP field        | Type             | Default  | Description                                                                                                                                                                                                                                                                                                                                            |
| ----------------- | ----------------- | ---------------- | -------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `url`             | `url`             | string           | Required | Absolute HTTP or HTTPS URL of the page to process.                                                                                                                                                                                                                                                                                                     |
| `screenshot`      | `screenshot`      | string           | `"full"` | full (default) captures the entire scroll height, top captures the first viewport, or a custom size WIDTHxHEIGHT with optional -ZOOM, e.g. 1280x800 or 1920x1080-75. Width/height 100 to 3840, zoom 25 to 300.                                                                                                                                         |
| `timeout`         | `timeout`         | number (integer) | `300`    | Maximum seconds to wait for the page to fully load before the request times out. Increase for slow or complex pages.                                                                                                                                                                                                                                   |
| `waitForSelector` | `waitForSelector` | string           | Omitted  | Pause until a specific CSS selector or text appears on the page. Useful for content that loads asynchronously after the initial page load. Requires a rendered page. Setting this parameter automatically forces browserRendering to true.                                                                                                             |
| `geoCode`         | `geoCode`         | string           | Omitted  | Two-letter country code to load the page from, sent in lowercase.                                                                                                                                                                                                                                                                                      |
| `maxAge`          | `maxAge`          | number (integer) | `0`      | Return a cached result of the same request when it is newer than the selected age. Set to 0 to always fetch fresh results. A cached result costs the same tokens as the original scrape.                                                                                                                                                               |
| `maxRetries`      | `maxRetries`      | number (integer) | Omitted  | Maximum number of retries, as a non-negative integer. Omit this parameter for no limit.                                                                                                                                                                                                                                                                |
| `tokenCap`        | `tokenCap`        | number (integer) | Omitted  | Maximum total tokens the scrape and its retries can use. Automatic retries are bounded by this cap, so the total tokens for a single run stay at or below the value you set. Omit for no limit.                                                                                                                                                        |
| `cookies`         | `cookies`         | string           | Omitted  | Cookies to send to the target site, as name=value pairs separated by semicolons (URL-encoded), for pages behind a login session. The gateway sends them as the Cookie header and never forwards the parameter itself. A standard Cookie request header works too; this parameter wins when both are sent. Requests with cookies skip the result cache. |

The request uses `browserRendering=true`, `html=false`, `markdown=false`, and `saveResult=true`; these are not service parameters. `screenshot` defaults to `full` and also accepts `top` or a `WIDTHxHEIGHT[-ZOOM]` viewport. `tokenCap` and `cookies` are sent only when set. The API still includes the page HTML in the response.

#### Example

```js
import { getScreenshot } from "@mrscraper/sdk";

const result = await getScreenshot("https://example.com", {
  screenshot: "top",
  timeout: 120,
  tokenCap: 20,
  cookies: "cookie_name=value",
});
console.log(result.data);
```

#### Response

The response body is JSON containing a base64 PNG screenshot and the page HTML, which the API includes even though html=false is sent.

**Success response**

```json
{
  "status_code": 200,
  "data": {
    "html": "<html>...</html>",
    "screenshot": "BASE64_PNG_DATA"
  },
  "headers": {
    "content-type": "application/json; charset=utf-8"
  }
}
```

### Scrape brand

#### Description

Extract a website's colors, typography, logos, and social links as JSON.

#### Parameters

| Parameter | HTTP field | Type   | Default  | Description                                        |
| --------- | ---------- | ------ | -------- | -------------------------------------------------- |
| `url`     | `url`      | string | Required | Absolute HTTP or HTTPS URL of the page to process. |

The HTTP deadline is fixed at 120 seconds. It is not a service parameter.

The request uses `action=brand-scraping` and `bundle=none`; page controls are not accepted.

#### Example

```js
import { scrapeBrand } from "@mrscraper/sdk";

const result = await scrapeBrand("https://example.com");
console.log(result.data);
```

#### Response

The API body contains message and a data object with job_id, status, url, final_url, brand, and error. Brand details are available at data.data.brand in the response envelope.

**Success response**

```json
{
  "status_code": 200,
  "data": {
    "data": {
      "job_id": "JOB_ID",
      "status": "succeeded",
      "url": "https://example.com",
      "final_url": "https://example.com",
      "brand": {
        "name": "Example brand",
        "colors": {
          "background": "#ffffff",
          "text": "#222222"
        },
        "typography": {
          "body": {
            "font_family": "Example font"
          }
        }
      },
      "error": null,
      "bundle_url": null
    },
    "message": "Example response"
  },
  "headers": {
    "content-type": "application/json"
  }
}
```

### Scrape JSON

#### Description

Extract structured JSON from a page using a natural-language prompt.

#### Parameters

| Parameter          | HTTP field         | Type             | Default                                       | Description                                                                                                                                                                                                                                |
| ------------------ | ------------------ | ---------------- | --------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `url`              | `url`              | string           | Required                                      | Absolute HTTP or HTTPS URL of the page to process.                                                                                                                                                                                         |
| `prompt`           | `prompt`           | string           | `"Extract all data as complete as possible."` | Describe the data shape you want back (e.g. fields like title, price, rating). This prompt only parses the scraped content. It cannot instruct the scraper flow itself.                                                                    |
| `html`             | `html`             | boolean          | `true`                                        | Whether to include the page HTML in the response.                                                                                                                                                                                          |
| `browserRendering` | `browserRendering` | boolean          | Omitted                                       | Whether to load the page in a browser: true enables it, false disables it unless required. Omit to try without a browser first and switch automatically if blocked. waitForSelector forces true.                                           |
| `timeout`          | `timeout`          | number (integer) | `300`                                         | Maximum seconds to wait for the page to fully load before the request times out. Increase for slow or complex pages.                                                                                                                       |
| `warmStart`        | `warmStart`        | boolean          | `false`                                       | Warm up session before going directly to the target URL.                                                                                                                                                                                   |
| `blockResources`   | `blockResources`   | boolean          | `false`                                       | Block images, fonts, and stylesheets from loading. Speeds up scraping and reduces bandwidth usage.                                                                                                                                         |
| `waitForSelector`  | `waitForSelector`  | string           | Omitted                                       | Pause until a specific CSS selector or text appears on the page. Useful for content that loads asynchronously after the initial page load. Requires a rendered page. Setting this parameter automatically forces browserRendering to true. |
| `geoCode`          | `geoCode`          | string           | Omitted                                       | Two-letter country code to load the page from, sent in lowercase.                                                                                                                                                                          |
| `maxAge`           | `maxAge`           | number (integer) | `0`                                           | Return a cached result of the same request when it is newer than the selected age. Set to 0 to always fetch fresh results. A cached result costs the same tokens as the original scrape.                                                   |
| `maxRetries`       | `maxRetries`       | number (integer) | Omitted                                       | Maximum number of retries, as a non-negative integer. Omit this parameter for no limit.                                                                                                                                                    |
| `screenshot`       | `screenshot`       | boolean          | `false`                                       | Whether to include a base64 screenshot in the response.                                                                                                                                                                                    |
| `tokenCap`         | `tokenCap`         | number (integer) | Omitted                                       | Maximum total tokens the scrape and its retries can use. Automatic retries are bounded by this cap, so the total tokens for a single run stay at or below the value you set. Omit for no limit.                                            |

The request uses `agent=general`, `saveResult=true`, and GET. `tokenCap` is sent only when set. If the encoded URL exceeds 8,000 characters, it switches to POST with `url`, `prompt`, and `agent` in the body; page controls remain in the query.

#### Example

```js
import { scrapeJson } from "@mrscraper/sdk";

const result = await scrapeJson("https://example.com", {
  prompt:
    'Extract the first 2 items with title and price. Json Schema: {"type":"array","items":{"type":"object","properties":{"title":{"type":"string"},"price":{"type":"string"}},"required":["title","price"]}}',
  browserRendering: true,
  tokenCap: 20,
});
console.log(result.data);
```

#### Response

Extraction results are in the API body's data field and follow the requested schema. Response metadata includes thread_id, token_usage, status, error, runtime, and cookies. html contains the page HTML unless disabled; markdown and screenshot can be empty strings.

**Success response**

```json
{
  "status_code": 200,
  "data": {
    "success": true,
    "data": [
      {
        "title": "Example item",
        "price": "10.00"
      }
    ],
    "thread_id": "THREAD_ID",
    "token_usage": 1,
    "html": "<html>...</html>",
    "markdown": "",
    "screenshot": "",
    "status": "Results ready",
    "error": "",
    "runtime": 1.23,
    "cookies": []
  },
  "headers": {
    "content-type": "application/json"
  }
}
```

### Web search

#### Description

Search the web and return ranked results with titles, URLs, descriptions, and sources.

#### Parameters

| Parameter    | HTTP field   | Type             | Default  | Description                                                                                       |
| ------------ | ------------ | ---------------- | -------- | ------------------------------------------------------------------------------------------------- |
| `query`      | `query`      | string           | Required | Search query text, trimmed before sending, containing 1 to 1000 characters.                       |
| `country`    | `country`    | string           | Omitted  | Two-letter country code to search from, sent in lowercase.                                        |
| `numResults` | `numResults` | number (integer) | `10`     | Number of search results to request, as an integer from 10 to 100. Fewer results may be returned. |

The HTTP deadline is fixed at 120 seconds. It is not a service parameter.

The request uses `action=websearch`. `country` is omitted unless set, so the API searches from the United States.

#### Example

```js
import { webSearch } from "@mrscraper/sdk";

const result = await webSearch("site:example.com documentation", {
  country: "id",
  numResults: 20,
});
console.log(result.data);
```

#### Response

The API body contains success, message, a data array, and tokenUsage. Each result includes rank, title, url, description, and source.

**Success response**

```json
{
  "status_code": 200,
  "data": {
    "success": true,
    "message": "Example response",
    "data": [
      {
        "rank": 1,
        "title": "Example result",
        "url": "https://example.com",
        "description": "Example result description.",
        "source": "example.com"
      }
    ],
    "tokenUsage": 1
  },
  "headers": {
    "content-type": "application/json; charset=utf-8"
  }
}
```

## Response format

Successful services use an envelope containing `status_code`, `data`, and `headers`. The `data` field contains the API response body; its field names are not converted to the SDK's naming style. Status preserves the complete body without adding summary fields.

```json
{
  "status_code": 200,
  "data": "<html><body>Example page content...</body></html>",
  "headers": {
    "content-type": "text/html; charset=utf-8"
  }
}
```

Responses are `MrScraperResponse<T>` objects. JSON becomes JavaScript values, text remains `string`, and binary remains `Buffer`. Sensitive response headers are removed for status.

## Error handling

Authentication, HTTP, network, and timeout failures throw `MrScraperError`. Its `status` property is the HTTP status when available. Invalid arguments throw `TypeError` or `RangeError` before the request.

```js
import { scrapeHtml, MrScraperError } from "@mrscraper/sdk";

try {
  await scrapeHtml("https://example.com");
} catch (error) {
  if (error instanceof MrScraperError)
    console.error(error.status, error.message);
  else throw error;
}
```

## Integration features

### Configuration

Functions return promises and use camelCase options. Omit optional controls or use `undefined`; explicit `false` and `0` are preserved. TypeScript exports include `PageOptions`, `LoadingOptions`, `HtmlOptions`, `MarkdownOptions`, `ScreenshotOptions`, `JsonOptions`, `WebSearchOptions`, `StatusOptions`, and `MrScraperResponse<T>`.

### Advanced usage

Supply a generic response body type when you know the returned API shape:

```ts
import { scrapeJson } from "@mrscraper/sdk";
const result = await scrapeJson<{ data: { title: string } }>(
  "https://example.com",
  { prompt: "Extract the page title" },
);
console.log(result.data.data.title);
```

Save screenshot JSON as an image when the API returns a base64 screenshot:

```js
import { getScreenshot } from "@mrscraper/sdk";
import { writeFile } from "node:fs/promises";
const result = await getScreenshot("https://example.com");
if (
  typeof result.data === "object" &&
  typeof result.data?.screenshot === "string"
) {
  await writeFile("page.png", Buffer.from(result.data.screenshot, "base64"));
}
```

### Troubleshooting

Check environment credentials when authentication fails. Use camelCase option names rather than snake_case. Page timeouts are integers from 1 to 330; status and search do not expose timeout options.

## Development and testing

### Automated checks

The automated suite checks service behavior without production API calls.

```bash
npm ci
npm test
npm run build
```

### Manual checks

The following commands call the live API using your credentials and consume quota.

```bash
npm run build
node file.js status
node file.js scrapeHtml https://example.com
node file.js webSearch "site:example.com documentation"
```

## License

MIT. See [LICENSE](./LICENSE).
