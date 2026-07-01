/** Slugify API origin string → content namespace key segment. */
export function slugifyContent(text: string): string {
  return String(text)
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '_')
    .replace(/^_|_$/g, '')
}
