import { readFileSync, readdirSync } from 'node:fs';
import { join, basename } from 'node:path';

/** A single retrievable chunk from a source document. */
export interface SourceChunk {
  /** Human-readable source name (filename without extension, or URL label). */
  sourceName: string;
  /** Pointer within the source: heading path or character offset range. */
  pointer: string;
  /** The chunk text that the TF-IDF index will operate over. */
  text: string;
}

// ---------------------------------------------------------------------------
// Heading-based markdown chunker
// ---------------------------------------------------------------------------

/**
 * Split markdown text into chunks by ATX headings (`#`, `##`, …).
 * Falls back to paragraph chunks of roughly 600 characters when a section
 * has no heading or its content is very long.
 */
export function chunkText(sourceName: string, text: string): SourceChunk[] {
  const chunks: SourceChunk[] = [];

  // Split on ATX headings, keeping the heading in the following segment.
  // Pattern: a line that starts with one or more # characters.
  const headingRe = /^(#{1,6}\s+.+)$/m;
  const sections = text.split(/(?=^#{1,6}\s)/m);

  for (const section of sections) {
    const trimmed = section.trim();
    if (!trimmed) continue;

    // Extract heading text as the pointer, strip markdown # prefix.
    const firstLine = trimmed.split('\n')[0];
    const headingMatch = firstLine.match(/^#{1,6}\s+(.+)$/);
    const heading = headingMatch ? headingMatch[1].trim() : '(intro)';

    // Skip heading-only chunks (no meaningful body content after the heading).
    // A chunk is heading-only when stripping the first line leaves nothing of
    // substance (empty, horizontal rule, or pure whitespace).
    if (headingMatch) {
      const body = trimmed.slice(firstLine.length).replace(/^[\s\-*]+/, '').trim();
      if (body.length < 10) continue;
    }

    // If the section is short enough, emit as a single chunk.
    if (trimmed.length <= 700) {
      chunks.push({ sourceName, pointer: heading, text: trimmed });
      continue;
    }

    // For longer sections, sub-chunk by paragraph (~600 chars), keeping the
    // heading on the first sub-chunk as context.
    const paragraphs = trimmed.split(/\n{2,}/);
    let buffer = '';
    let subIdx = 0;

    const flush = () => {
      const t = buffer.trim();
      if (t) {
        const pointer = subIdx === 0 ? heading : `${heading} (part ${subIdx + 1})`;
        chunks.push({ sourceName, pointer, text: t });
        subIdx++;
      }
      buffer = '';
    };

    for (const para of paragraphs) {
      if (buffer.length + para.length > 600) {
        flush();
      }
      buffer += (buffer ? '\n\n' : '') + para;
    }
    flush();
  }

  // If nothing matched (plain text with no headings), fall back to 600-char
  // paragraph chunks.
  if (chunks.length === 0) {
    const paragraphs = text.split(/\n{2,}/);
    let buffer = '';
    let idx = 0;

    const flush = () => {
      const t = buffer.trim();
      if (t) {
        chunks.push({ sourceName, pointer: `chunk-${idx}`, text: t });
        idx++;
      }
      buffer = '';
    };

    for (const para of paragraphs) {
      if (buffer.length + para.length > 600) flush();
      buffer += (buffer ? '\n\n' : '') + para;
    }
    flush();
  }

  return chunks;
}

// ---------------------------------------------------------------------------
// File source loader
// ---------------------------------------------------------------------------

/**
 * Read every `.md` and `.txt` file in `dir`, chunk each one, and return
 * the combined list.  The source name is the filename without its extension.
 */
export function loadFileSources(dir: string): SourceChunk[] {
  const all: SourceChunk[] = [];

  let entries: string[];
  try {
    entries = readdirSync(dir);
  } catch {
    // Directory doesn't exist yet — return empty; sources can be added later.
    return [];
  }

  for (const entry of entries) {
    if (!entry.endsWith('.md') && !entry.endsWith('.txt')) continue;

    const filePath = join(dir, entry);
    const sourceName = basename(entry, entry.endsWith('.md') ? '.md' : '.txt');

    let content: string;
    try {
      content = readFileSync(filePath, 'utf-8');
    } catch {
      // Skip files we can't read (permissions, etc.).
      continue;
    }

    const fileChunks = chunkText(sourceName, content);
    // Prefix pointer with filename so citations are unambiguous.
    for (const chunk of fileChunks) {
      all.push({
        ...chunk,
        pointer: `${entry} → ${chunk.pointer}`,
      });
    }
  }

  return all;
}

// ---------------------------------------------------------------------------
// URL source fetcher
// ---------------------------------------------------------------------------

/** Crude HTML tag stripper — keeps text content and collapses whitespace. */
function stripHtml(html: string): string {
  // Remove script and style blocks entirely.
  let text = html
    .replace(/<script[\s\S]*?<\/script>/gi, ' ')
    .replace(/<style[\s\S]*?<\/style>/gi, ' ');

  // Replace block-level tags with newlines for paragraph detection.
  text = text.replace(/<\/?(p|div|h[1-6]|li|tr|br|section|article)[^>]*>/gi, '\n');

  // Strip all remaining tags.
  text = text.replace(/<[^>]+>/g, ' ');

  // Decode common HTML entities.
  text = text
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&nbsp;/g, ' ');

  // Collapse excess whitespace while preserving paragraph breaks.
  text = text
    .replace(/[ \t]+/g, ' ')
    .replace(/\n{3,}/g, '\n\n')
    .trim();

  return text;
}

/**
 * Fetch a URL, strip HTML, chunk the text, and return source chunks.
 * Uses the global `fetch` available in Node 24.
 */
export async function fetchUrlSource(
  name: string,
  url: string,
): Promise<SourceChunk[]> {
  const response = await fetch(url, {
    headers: { 'User-Agent': 'HauntedHelpdesk/1.0' },
    signal: AbortSignal.timeout(10_000),
  });

  if (!response.ok) {
    throw new Error(
      `Failed to fetch ${url}: HTTP ${response.status} ${response.statusText}`,
    );
  }

  const contentType = response.headers.get('content-type') ?? '';
  let text: string;

  if (contentType.includes('text/html')) {
    const html = await response.text();
    text = stripHtml(html);
  } else {
    // Treat as plain text / markdown.
    text = await response.text();
  }

  const rawChunks = chunkText(name, text);

  // Prefix each pointer with the URL for unambiguous citation.
  return rawChunks.map((chunk) => ({
    ...chunk,
    pointer: `${url} → ${chunk.pointer}`,
  }));
}
