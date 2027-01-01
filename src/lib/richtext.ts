import type { Person } from './types';

const ALLOWED_TAGS = new Set([
  'B',
  'STRONG',
  'I',
  'EM',
  'U',
  'S',
  'STRIKE',
  'UL',
  'OL',
  'LI',
  'BLOCKQUOTE',
  'BR',
  'P',
  'DIV',
  'A',
  'SPAN',
]);

/**
 * Sanitizes rich text HTML to allow only safe formatting tags, links, and mention chips.
 */
export function sanitizeRichHtml(raw: string): string {
  if (!raw) return '';
  // If plain text without HTML tags, escape and convert newlines to <br>
  if (!/[<>]/.test(raw)) {
    return raw
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/\n/g, '<br />');
  }

  if (typeof DOMParser === 'undefined') return raw;

  const doc = new DOMParser().parseFromString(raw, 'text/html');

  const cleanNode = (node: Node): void => {
    const children = Array.from(node.childNodes);
    for (const child of children) {
      if (child.nodeType === Node.ELEMENT_NODE) {
        const el = child as HTMLElement;
        if (!ALLOWED_TAGS.has(el.tagName)) {
          // Replace disallowed tag with its text content
          const text = doc.createTextNode(el.textContent ?? '');
          el.replaceWith(text);
          continue;
        }

        // Strip all attributes except safe ones
        const attrs = Array.from(el.attributes);
        for (const attr of attrs) {
          const name = attr.name.toLowerCase();
          if (el.tagName === 'A' && name === 'href') {
            const val = attr.value.trim();
            if (!/^https?:\/\//i.test(val) && !/^mailto:/i.test(val)) {
              el.removeAttribute(attr.name);
            }
          } else if (el.tagName === 'SPAN' && (name === 'data-mention-id' || name === 'class')) {
            if (name === 'class' && attr.value !== 'mention-chip') {
              el.removeAttribute(attr.name);
            }
          } else {
            el.removeAttribute(attr.name);
          }
        }

        if (el.tagName === 'A' && el.getAttribute('href')) {
          el.setAttribute('target', '_blank');
          el.setAttribute('rel', 'noopener noreferrer');
        }

        cleanNode(el);
      }
    }
  };

  cleanNode(doc.body);
  return doc.body.innerHTML;
}

/**
 * Extracts unique Person IDs mentioned via data-mention-id spans or @Name text.
 */
export function extractMentionedPersonIds(content: string, people: Person[]): string[] {
  if (!content) return [];
  const found = new Set<string>();

  // 1. Check explicit data-mention-id attributes
  const attrRegex = /data-mention-id="([^"]+)"/g;
  let match: RegExpExecArray | null;
  while ((match = attrRegex.exec(content)) !== null) {
    const id = match[1];
    if (people.some((p) => p.id === id)) {
      found.add(id);
    }
  }

  // 2. Check plain @Name / @username text tokens
  const plainText = content.replace(/<[^>]+>/g, ' ');
  const tokenRegex = /@([a-zA-Z0-9._-]+)/g;
  while ((match = tokenRegex.exec(plainText)) !== null) {
    const token = match[1].toLowerCase();
    const person = people.find(
      (p) =>
        p.firstName.toLowerCase() === token ||
        p.name.toLowerCase().replace(/\s+/g, '') === token ||
        (p.username && p.username.toLowerCase() === token)
    );
    if (person) {
      found.add(person.id);
    }
  }

  return Array.from(found);
}
