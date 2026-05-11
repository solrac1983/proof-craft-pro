import { sanitize } from "https://esm.sh/isomorphic-dompurify@1.2.0";

/**
 * Shared sanitization rules for backend and frontend.
 * Pre-configured for TipTap editor and formula support.
 */
export const SANITIZATION_CONFIG = {
  ALLOWED_TAGS: [
    "p", "br", "b", "i", "u", "s", "em", "strong", "span", 
    "h1", "h2", "h3", "h4", "h5", "h6", 
    "ul", "ol", "li", 
    "blockquote", "hr",
    "table", "thead", "tbody", "tr", "th", "td",
    "img", "a",
    "div", "pre", "code"
  ],
  ALLOWED_ATTR: [
    "style", "class", "id", 
    "src", "alt", "width", "height", "data-id", "data-src",
    "href", "target", "rel",
    "data-type", "data-formula", "data-display", // Formula attributes
    "data-q-id", "data-q-number", "data-q-subject", "data-q-topic", "data-q-difficulty", "data-q-points", "data-q-answer", "data-q-tags", "data-q-vg", // Question attributes
    "data-question-block", "data-question-stem", "data-alternative-list", "data-alternative-item", "data-letter", "data-correct",
    "data-pb-orig-mt", "data-page-break-shift", "data-blank-page" // Layout attributes
  ],
  ADD_ATTR: ["target"],
  FORBID_ATTR: ["onerror", "onclick", "onload"],
};

/**
 * Sanitizes HTML content on the backend using isomorphic-dompurify.
 */
export function sanitizeHtml(html: string): string {
  if (!html) return "";
  return sanitize(html, SANITIZATION_CONFIG);
}

/**
 * Validates formula content (simple LaTeX validation).
 */
export function validateFormula(formula: string): boolean {
  if (!formula) return false;
  
  let openBraces = 0;
  for (const char of formula) {
    if (char === "{") openBraces++;
    if (char === "}") openBraces--;
    if (openBraces < 0) return false;
  }
  
  return openBraces === 0;
}
