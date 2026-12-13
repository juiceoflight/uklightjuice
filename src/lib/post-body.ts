/**
 * The post bodies imported from the WordPress site still carry the page-builder
 * wrapper markup. Two of those blocks don't belong in the new article layout:
 *
 * - `wp-block-cover` is the old full-width title banner, which would duplicate
 *   the heading the new blog layout renders.
 * - `wp-block-uagb-post-grid` is a "related posts" grid that would repeat the
 *   blog index inside every article.
 *
 * Both are removed by locating the opening `<div>` and walking to its matching
 * close tag, so nested markup survives intact.
 */

const BLOCK_MARKERS = ['wp-block-cover', 'wp-block-uagb-post-grid'];

export function postBody(html: string): string {
  let out = html;

  for (const marker of BLOCK_MARKERS) {
    let start = findBlockStart(out, marker);

    while (start !== -1) {
      const end = findBlockEnd(out, start);
      out = out.slice(0, start) + out.slice(end);
      start = findBlockStart(out, marker);
    }
  }

  return out;
}

function findBlockStart(html: string, marker: string): number {
  // Match `class="... marker ..."` as a whole class name, so
  // `wp-block-cover__image-background` doesn't match `wp-block-cover`.
  const classAttr = /class="([^"]*)"/g;
  let match: RegExpExecArray | null;

  while ((match = classAttr.exec(html))) {
    const classes = match[1].split(/\s+/);
    if (!classes.includes(marker)) continue;

    const tagStart = html.lastIndexOf('<div', match.index);
    const tagEnd = html.indexOf('>', match.index);
    if (tagStart === -1 || tagEnd === -1) continue;

    return tagStart;
  }

  return -1;
}

function findBlockEnd(html: string, start: number): number {
  const tags = /<div\b[^>]*>|<\/div>/gi;
  tags.lastIndex = start;

  let depth = 0;
  let match: RegExpExecArray | null;

  while ((match = tags.exec(html))) {
    if (match[0].startsWith('</')) {
      depth -= 1;
      if (depth === 0) return tags.lastIndex;
    } else {
      depth += 1;
    }
  }

  return html.length;
}
