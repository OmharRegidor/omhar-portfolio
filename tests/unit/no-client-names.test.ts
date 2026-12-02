import { describe, it, expect } from "vitest";
import { readFileSync } from "node:fs";
import { join } from "node:path";

// Client names must not show up anywhere a person, a search engine or an AI
// reads the site. Links to the clients' live sites (href, src, url values and
// bare domains) are allowed, so URLs are stripped before checking.
const CLIENT_NAMES = [
  /binukbok/i,
  /sweet\s?blooms/i,
  /\bjaza\b/i,
  /\bcrisia\b/i,
  /\bhera\b/i,
  /herabathroom/i,
  /\bathena\b/i,
  /\bcomfit\b/i,
  /eminent star/i,
  /peak\s?360/i,
  /hsieh/i,
  /mentoring\s?sg/i,
  /\bk2sd\b/i,
  /\bmoviin\b/i,
  /smart retirement/i,
  /\bskagit\b/i,
  /\bniku\b/i,
  /\bkinzua\b/i,
  /\btmj\b/i,
];

const root = process.cwd();
const read = (path: string) => readFileSync(join(root, path), "utf8");

/** Removes URLs, attribute values that hold links, and bare domains. */
function stripUrls(text: string): string {
  return text
    .replace(/\b(?:href|src|srcset|url|data-src)\s*[:=]\s*(["'])[^"']*\1/gi, "")
    .replace(/https?:\/\/[^\s"'<>)]+/gi, "")
    .replace(/\b[\w-]+(?:\.[\w-]+)*\.(?:com|ph|app|net|org|io|de|sg)(?:\/[^\s"'<>]*)?/gi, "");
}

/** Visible text of an HTML page: no tags or URLs, but keeps alt/aria-label/title text. */
function visibleHtmlText(html: string): string {
  const attrText = [...html.matchAll(/\b(?:alt|aria-label|title|content)\s*=\s*"([^"]*)"/gi)]
    .map((m) => m[1])
    .join(" ");
  const body = html.replace(/<[^>]*>/g, " ");
  return stripUrls(`${body} ${attrText}`);
}

function findNames(text: string): string[] {
  return CLIENT_NAMES.filter((re) => re.test(text)).map((re) => re.source);
}

describe("no client names on the site", () => {
  it.each(["content/projects.ts", "content/recommendations.ts", "public/llms.txt", "public/atelier/ask-omhar.js"])(
    "%s has no client names outside URLs",
    (path) => {
      const text = stripUrls(read(path)).replace(/slug:\s*"[^"]*"/g, "");
      expect(findNames(text)).toEqual([]);
    },
  );

  it.each(["public/atelier/index.html", "public/atelier/automations.html"])(
    "%s has no client names in its visible text",
    (path) => {
      expect(findNames(visibleHtmlText(read(path)))).toEqual([]);
    },
  );
});
