export interface FaqItem {
  question: string;
  answer: string;
}

/** Strip inline Markdown/HTML so schema text matches what a reader sees. */
function plainInline(text: string): string {
  return text
    .replace(/!\[([^\]]*)\]\([^)]*\)/g, "$1")
    .replace(/\[([^\]]+)\]\([^)]*\)/g, "$1")
    .replace(/<((?:https?:\/\/|mailto:)[^>]+)>/g, "$1")
    .replace(/<\/?[A-Za-z][^>]*>/g, "")
    .replace(/`([^`]+)`/g, "$1")
    .replace(/\*\*([^*]+)\*\*/g, "$1")
    .replace(/__([^_]+)__/g, "$1")
    .replace(/~~([^~]+)~~/g, "$1")
    .replace(/(^|[^\w])\*([^*\n]+)\*(?=[^\w]|$)/g, "$1$2")
    .replace(/(^|[^\w])_([^_\n]+)_(?=[^\w]|$)/g, "$1$2")
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&#x27;|&apos;|&#39;/g, "'")
    .replace(/&nbsp;/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function plainBlocks(lines: string[]): string {
  const blocks: string[] = [];
  let current: string[] = [];

  const flush = () => {
    if (!current.length) return;
    const text = plainInline(current.join(" "));
    if (text) blocks.push(text);
    current = [];
  };

  for (const line of lines) {
    const trimmed = line.trim();
    if (!trimmed || /^---+$/.test(trimmed)) {
      flush();
      continue;
    }
    current.push(trimmed.replace(/^>\s?/, "").replace(/^(?:[-*+]|\d+\.)\s+/, ""));
  }
  flush();
  return blocks.join("\n\n");
}

/**
 * Extract Q&A pairs from an MDX article's FAQ section. FAQ sections are H2
 * headings ending in "questions"; each question is an H3 ending in "?", with
 * its plain-text answer in the lines below. MDX components after an answer
 * (for example <GuideProduct>) are skipped. Put a faq-end MDX comment before any closing
 * paragraph that follows the last answer, or it becomes part of that answer.
 */
export function getFaqItems(content: string): FaqItem[] {
  const items: FaqItem[] = [];
  const lines = content.split(/\r?\n/);
  let inFence = false;
  let inFaqSection = false;
  let current: { question: string; answerLines: string[] } | null = null;

  const flush = () => {
    if (!current) return;
    const answer = plainBlocks(current.answerLines);
    if (answer) items.push({ question: current.question, answer });
    current = null;
  };

  for (const line of lines) {
    if (/^\s*(```|~~~)/.test(line)) {
      inFence = !inFence;
      continue;
    }
    if (inFence) continue;

    const h2 = /^##\s+(.+?)\s*#*\s*$/.exec(line);
    if (h2) {
      flush();
      inFaqSection = /\bquestions\s*$/i.test(plainInline(h2[1]));
      continue;
    }
    if (/^#\s+/.test(line)) {
      flush();
      inFaqSection = false;
      continue;
    }
    if (!inFaqSection) continue;

    const h3 = /^###\s+(.+?)\s*#*\s*$/.exec(line);
    if (h3) {
      flush();
      const question = plainInline(h3[1]);
      current = question.endsWith("?") ? { question, answerLines: [] } : null;
      continue;
    }
    if (!current) continue;

    // A JSX/MDX block starts a call-to-action or tool, not part of the answer. The
    // faq-end comment does the same job when closing prose follows the last answer.
    if (/^\s*(?:<\/?[A-Z]|\{\/\*\s*faq-end\b)/.test(line)) {
      flush();
      continue;
    }
    current.answerLines.push(line);
  }
  flush();
  return items;
}
