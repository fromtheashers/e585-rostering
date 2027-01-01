/**
 * Song reference links. Only http(s) addresses are kept, so a link can never run script.
 * Returns "" for an empty box, the tidy address for a good one, and null for one that isn't a web address.
 */
export function cleanLink(raw: string): string | null {
  const text = raw.trim();
  if (!text) return "";
  if (text.length > 500) return null;
  // People often paste "youtube.com/watch?v=…" or "youtu.be/…" without the https:// part.
  const withScheme = /^[a-z][a-z0-9+.-]*:/i.test(text) ? text : `https://${text}`;
  let url: URL;
  try {
    url = new URL(withScheme);
  } catch {
    return null;
  }
  if (url.protocol !== "https:" && url.protocol !== "http:") return null;
  if (!url.hostname.includes(".")) return null;
  return url.href;
}

/** What the link is called on a song: "YouTube" for YouTube links, otherwise the site's name. */
export function linkLabel(href: string): string {
  try {
    const host = new URL(href).hostname.replace(/^(www|m|music)\./, "");
    if (host === "youtube.com" || host === "youtu.be") return "YouTube";
    return host;
  } catch {
    return "Link";
  }
}
