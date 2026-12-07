// Helpers for working with "## " sections of a Markdown document.

const isFence = (line) => /^\s*(```|~~~)/.test(line);
const headingText = (line) => line.replace(/^##\s+/, '').trim();

/**
 * Finds the "## heading" section (heading line through the line before the next
 * "# " or "## " heading). Ignores headings inside code blocks.
 * Returns { start, end } line indexes (end exclusive) or null.
 */
export function findSection(markdown, heading) {
  const lines = markdown.split('\n');
  const target = heading.trim();
  let inFence = false;
  let start = -1;

  for (let i = 0; i < lines.length; i++) {
    if (isFence(lines[i])) inFence = !inFence;
    if (inFence) continue;
    const isTopHeading = /^#{1,2}\s/.test(lines[i]);
    if (start === -1) {
      if (/^##\s/.test(lines[i]) && headingText(lines[i]) === target) start = i;
    } else if (isTopHeading) {
      return { lines, start, end: i };
    }
  }
  return start === -1 ? null : { lines, start, end: lines.length };
}

export function getSection(markdown, heading) {
  const found = findSection(markdown, heading);
  return found ? found.lines.slice(found.start, found.end).join('\n').trim() : null;
}

export function replaceSection(markdown, heading, newSection) {
  const found = findSection(markdown, heading);
  if (!found) return null;
  const { lines, start, end } = found;
  return [...lines.slice(0, start), newSection.trim(), '', ...lines.slice(end)].join('\n').replace(/\n{3,}/g, '\n\n');
}
