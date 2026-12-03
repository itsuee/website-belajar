export interface MathSegment {
  type: 'text' | 'inline-math' | 'block-math';
  content: string;
}

/**
 * Splits mixed prose + LaTeX math ($...$ or $$...$$) into safe render segments.
 * Currency strings like "$50" or "$ 10" stay plain text rather than triggering math mode.
 */
export function splitMathSegments(input: string): MathSegment[] {
  if (!input) return [];

  const segments: MathSegment[] = [];
  let cursor = 0;
  const len = input.length;

  const pushText = (text: string) => {
    if (!text) return;
    const prev = segments[segments.length - 1];
    if (prev && prev.type === 'text') {
      prev.content += text;
    } else {
      segments.push({ type: 'text', content: text });
    }
  };

  while (cursor < len) {
    const dollarIdx = input.indexOf('$', cursor);
    if (dollarIdx === -1) {
      pushText(input.slice(cursor));
      break;
    }

    // Escaped dollar \$
    if (dollarIdx > 0 && input[dollarIdx - 1] === '\\') {
      pushText(input.slice(cursor, dollarIdx - 1) + '$');
      cursor = dollarIdx + 1;
      continue;
    }

    // Block math $$...$$
    if (input[dollarIdx + 1] === '$') {
      const closeIdx = input.indexOf('$$', dollarIdx + 2);
      if (closeIdx !== -1) {
        const inner = input.slice(dollarIdx + 2, closeIdx).trim();
        if (inner.length > 0) {
          pushText(input.slice(cursor, dollarIdx));
          segments.push({ type: 'block-math', content: inner });
          cursor = closeIdx + 2;
          continue;
        }
      }
      pushText(input.slice(cursor, dollarIdx + 2));
      cursor = dollarIdx + 2;
      continue;
    }

    // Inline math $...$
    // Must not start with whitespace and must not cross newlines
    const afterOpen = input[dollarIdx + 1];
    if (!afterOpen || /\s/.test(afterOpen)) {
      pushText(input.slice(cursor, dollarIdx + 1));
      cursor = dollarIdx + 1;
      continue;
    }

    let closeIdx = dollarIdx + 1;
    let foundClose = false;
    while (closeIdx < len) {
      const ch = input[closeIdx];
      if (ch === '\n') break;
      if (ch === '$' && input[closeIdx - 1] !== '\\') {
        foundClose = true;
        break;
      }
      closeIdx++;
    }

    if (!foundClose || closeIdx === dollarIdx + 1) {
      pushText(input.slice(cursor, dollarIdx + 1));
      cursor = dollarIdx + 1;
      continue;
    }

    const innerRaw = input.slice(dollarIdx + 1, closeIdx);
    // Avoid treating trailing-space "$50 and $100" pairs or pure numbers as math
    const endsWithSpace = /\s$/.test(innerRaw);
    const looksLikeCurrencyOnly = /^\d+(?:[.,]\d+)?(?:\s|$)/.test(innerRaw);
    if (endsWithSpace || looksLikeCurrencyOnly) {
      pushText(input.slice(cursor, dollarIdx + 1));
      cursor = dollarIdx + 1;
      continue;
    }

    pushText(input.slice(cursor, dollarIdx));
    segments.push({ type: 'inline-math', content: innerRaw.trim() });
    cursor = closeIdx + 1;
  }

  return segments;
}
