/** Wraps text onto lines fitting maxWidth, preferring whitespace boundaries and splitting long tokens only when needed. */
export function wrapTextLines(
  text: string,
  maxWidth: number,
  measureWidth: (s: string) => number,
): string[] {
  const words = text.trim().split(/\s+/).filter(Boolean);
  if (words.length === 0) return [];
  const lines: string[] = [];
  let current = "";
  for (const word of words) {
    if (current) {
      const candidate = `${current} ${word}`;
      if (measureWidth(candidate) <= maxWidth) {
        current = candidate;
        continue;
      }
      lines.push(current);
      current = "";
    }
    if (measureWidth(word) <= maxWidth) {
      current = word;
      continue;
    }
    let chunk = "";
    for (const ch of word) {
      if (chunk && measureWidth(chunk + ch) > maxWidth) {
        lines.push(chunk);
        chunk = ch;
      } else {
        chunk += ch;
      }
    }
    current = chunk;
  }
  if (current) lines.push(current);
  return lines;
}
