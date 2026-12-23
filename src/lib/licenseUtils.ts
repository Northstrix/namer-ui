export interface ParsedLinkSegment {
  type: "text" | "link";
  text: string;
  href?: string;
}

export interface LicenseEntry {
  headerLine: string;
  copyrightLine: string;
  bodyParagraphs: string[];
  rawBlock: string;
  isNamerUi?: boolean;
}

export type LicenseSectionHeadingKey =
  | "license"
  | "license_and_attribution"
  | "licenses_and_attribution";

export interface ParsedComponentAttribution {
  entries: LicenseEntry[];
  licenseEntries: LicenseEntry[];
  attributionEntries: string[];
  licenseCount: number;
  attributionCount: number;
  headingType: "singular" | "plural";
  headingKey: LicenseSectionHeadingKey;
  formattedWithDoubleBlankLines: string;
}

const MIT_BODY_PARAGRAPHS = [
  'Permission is hereby granted, free of charge, to any person obtaining a copy of this software and associated documentation files (the "Software"), to deal in the Software without restriction, including without limitation the rights to use, copy, modify, merge, publish, distribute, sublicense, and/or sell copies of the Software, and to permit persons to whom the Software is furnished to do so, subject to the following conditions:',
  "The above copyright notice and this permission notice shall be included in all copies or substantial portions of the Software.",
  'THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY, FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM, OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE SOFTWARE.',
];

const DEFAULT_YEAR = "2026";

export const NAMER_UI_LICENSE_HEADER =
  "[Namer UI](https://github.com/Northstrix/namer-ui) by [Maxim Bortnikov](https://maxim-bortnikov.netlify.app/)";
export const NAMER_UI_COPYRIGHT_LINE = `Copyright (c) ${DEFAULT_YEAR} Maxim Bortnikov (https://github.com/Northstrix/namer-ui)`;

export function createNamerUiLicenseEntry(): LicenseEntry {
  return {
    headerLine: NAMER_UI_LICENSE_HEADER,
    copyrightLine: NAMER_UI_COPYRIGHT_LINE,
    bodyParagraphs: [...MIT_BODY_PARAGRAPHS],
    rawBlock: [
      NAMER_UI_LICENSE_HEADER,
      NAMER_UI_COPYRIGHT_LINE,
      ...MIT_BODY_PARAGRAPHS,
    ].join("\n\n"),
    isNamerUi: true,
  };
}

/**
 * Validates URL protocols before rendering external anchor links.
 */
export function isSafeHref(href: string): boolean {
  const trimmed = href.trim();
  if (!trimmed) return false;
  if (trimmed.startsWith("/")) return !trimmed.startsWith("//");
  try {
    const parsed = new URL(trimmed);
    return parsed.protocol === "https:" || parsed.protocol === "http:";
  } catch {
    return false;
  }
}

/**
 * Splits a single line containing markdown links `[Label](url)` into safe JSX-renderable segments.
 */
export function parseMarkdownLinks(input: string): ParsedLinkSegment[] {
  const segments: ParsedLinkSegment[] = [];
  const regex = /\[([^\]]+)\]\(([^)]+)\)/g;
  let lastIndex = 0;
  let match: RegExpExecArray | null;

  while ((match = regex.exec(input)) !== null) {
    if (match.index > lastIndex) {
      segments.push({
        type: "text",
        text: input.slice(lastIndex, match.index),
      });
    }
    const label = match[1];
    const href = match[2];
    if (isSafeHref(href)) {
      segments.push({ type: "link", text: label, href });
    } else {
      segments.push({ type: "text", text: label });
    }
    lastIndex = regex.lastIndex;
  }

  if (lastIndex < input.length) {
    segments.push({ type: "text", text: input.slice(lastIndex) });
  }

  return segments.length > 0 ? segments : [{ type: "text", text: input }];
}

function isNamerUiBlock(block: string): boolean {
  const lower = block.toLowerCase();
  return (
    lower.includes("github.com/northstrix/namer-ui") &&
    (lower.includes("maxim bortnikov") || lower.includes("[namer ui]"))
  );
}

function hasExplicitLicenseText(block: string): boolean {
  return (
    block.includes("Permission is hereby granted") ||
    block.includes("Copyright (c)")
  );
}

function parseExplicitLicenseBlock(block: string): LicenseEntry {
  const paragraphs = block
    .split(/\r?\n\s*\r?\n/)
    .map((p) => p.trim())
    .filter(Boolean);

  const headerLine = paragraphs[0] || NAMER_UI_LICENSE_HEADER;
  const copyrightLine =
    paragraphs[1] ||
    `Copyright (c) ${DEFAULT_YEAR}`;
  const bodyParagraphs = paragraphs.slice(2);

  return {
    headerLine,
    copyrightLine,
    bodyParagraphs:
      bodyParagraphs.length > 0 ? bodyParagraphs : [...MIT_BODY_PARAGRAPHS],
    rawBlock: [
      headerLine,
      copyrightLine,
      ...(bodyParagraphs.length > 0 ? bodyParagraphs : MIT_BODY_PARAGRAPHS),
    ].join("\n\n"),
    isNamerUi: isNamerUiBlock(block),
  };
}

/**
 * Normalizes a component's credit / license field so:
 * 1. Namer UI's own MIT license is ALWAYS included once (never duplicated if already present in `creditRaw`).
 * 2. Explicit third-party licenses (`Copyright (c)` / `Permission is hereby granted`) are kept as full license entries.
 * 3. Non-licensed credits (code/design links without license text and photo credits) are stored cleanly in `attributionEntries` rather than fabricated into MIT blocks.
 * 4. Returns a deterministic dynamic heading key:
 *    - "license": only Namer UI's license (`1` license, `0` attributions)
 *    - "license_and_attribution": Namer UI's license (`1`) + `>= 1` attributions without additional licenses
 *    - "licenses_and_attribution": Namer UI's license + `>= 1` third-party license(s) (`>= 2` licenses)
 */
export function parseComponentLicenses(
  creditRaw?: string
): ParsedComponentAttribution {
  const trimmed = (creditRaw || "").trim();
  const namerEntry = createNamerUiLicenseEntry();
  const thirdPartyLicenses: LicenseEntry[] = [];
  const attributionEntries: string[] = [];
  let explicitNamerEntry: LicenseEntry | null = null;

  if (trimmed) {
    const doubleBlankChunks = trimmed
      .split(/\r?\n[ \t]*\r?\n[ \t]*\r?\n/)
      .map((c) => c.trim())
      .filter(Boolean);

    for (const chunk of doubleBlankChunks) {
      if (hasExplicitLicenseText(chunk)) {
        const parsed = parseExplicitLicenseBlock(chunk);
        if (parsed.isNamerUi) {
          if (!explicitNamerEntry) {
            explicitNamerEntry = parsed;
          }
        } else {
          thirdPartyLicenses.push(parsed);
        }
      } else {
        const lines = chunk
          .split(/\r?\n/)
          .map((l) => l.trim())
          .filter(Boolean);
        for (const line of lines) {
          attributionEntries.push(line);
        }
      }
    }
  }

  const licenseEntries: LicenseEntry[] = [
    explicitNamerEntry ?? namerEntry,
    ...thirdPartyLicenses,
  ];

  const licenseCount = licenseEntries.length;
  const attributionCount = attributionEntries.length;

  let headingKey: LicenseSectionHeadingKey = "license";
  if (licenseCount >= 2) {
    headingKey = "licenses_and_attribution";
  } else if (attributionCount > 0) {
    headingKey = "license_and_attribution";
  }

  return {
    entries: licenseEntries,
    licenseEntries,
    attributionEntries,
    licenseCount,
    attributionCount,
    headingType: licenseCount === 1 ? "singular" : "plural",
    headingKey,
    formattedWithDoubleBlankLines: licenseEntries
      .map((e) => e.rawBlock)
      .join("\n\n\n"),
  };
}
