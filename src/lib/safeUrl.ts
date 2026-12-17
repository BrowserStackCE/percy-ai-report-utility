/**
 * Links come from Percy API data (branch, commit, PR, Figma, page URLs). Only http(s) URLs are safe to
 * put in an href: `javascript:` and `data:` URLs would run script when clicked.
 */
export function safeHref(url: string | null | undefined): string | undefined {
  if (!url) return undefined;
  try {
    const parsed = new URL(url);
    return parsed.protocol === "https:" || parsed.protocol === "http:"
      ? parsed.toString()
      : undefined;
  } catch {
    return undefined;
  }
}
