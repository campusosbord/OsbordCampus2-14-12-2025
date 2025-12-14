import DOMPurify from 'dompurify';

/**
 * Sanitizes HTML content to prevent XSS attacks
 * @param html Raw HTML string
 * @returns Sanitized HTML safe for rendering
 */
export const sanitizeHtml = (html: string): string => {
  if (!html) return '';
  
  // Configure DOMPurify to allow rich text elements but remove dangerous content
  const clean = DOMPurify.sanitize(html, {
    ALLOWED_TAGS: [
      'p', 'br', 'strong', 'b', 'em', 'i', 'u', 'span', 'div',
      'h1', 'h2', 'h3', 'h4', 'h5', 'h6',
      'ul', 'ol', 'li',
      'a', 'img',
      'blockquote', 'pre', 'code',
      'table', 'thead', 'tbody', 'tr', 'td', 'th'
    ],
    ALLOWED_ATTR: [
      'href', 'target', 'rel', 'src', 'alt', 'title',
      'style', 'class', 'id',
      'width', 'height', 'max-width', 'max-height',
      'start'
    ],
    ALLOWED_URI_REGEXP: /^(?:(?:(?:f|ht)tps?|mailto|tel|callto|cid|xmpp|data):|[^a-z]|[a-z+.\-]+(?:[^a-z+.\-:]|$))/i,
    ADD_ATTR: ['target', 'rel'],
    ADD_TAGS: ['iframe'],
    FORBID_TAGS: ['script', 'object', 'embed', 'form', 'input', 'button'],
    FORBID_ATTR: ['onclick', 'onload', 'onerror', 'onmouseover', 'onfocus'],
    KEEP_CONTENT: true,
    USE_PROFILES: { html: true }
  });

  return clean;
};

/**
 * Creates a safe props object for React's dangerouslySetInnerHTML
 * @param html Raw HTML string
 * @returns Safe props object
 */
export const createSafeHtml = (html: string) => ({
  __html: sanitizeHtml(html)
});

/**
 * Safely sets innerHTML on a DOM element
 * @param element DOM element
 * @param html Raw HTML string
 */
export const setSafeInnerHTML = (element: HTMLElement, html: string) => {
  element.innerHTML = sanitizeHtml(html);
};