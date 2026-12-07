export function slugify(value: string) {
  return value
    .toLowerCase()
    .trim()
    .replace(/[^\p{L}\p{N}]+/gu, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 80) || `item-${Date.now()}`;
}

export function formatBytes(bytes: number) {
  if (!bytes || bytes <= 0) return "—";
  const units = ["B", "KB", "MB", "GB"];
  let size = bytes;
  let unit = 0;
  while (size >= 1024 && unit < units.length - 1) {
    size /= 1024;
    unit++;
  }
  return `${size.toFixed(size >= 10 || unit === 0 ? 0 : 1)} ${units[unit]}`;
}

export function formatDate(value: Date | string | null | undefined) {
  if (!value) return "—";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return String(value);
  return new Intl.DateTimeFormat("en", { year: "numeric", month: "short", day: "numeric" }).format(date);
}

export function clampText(value: string, max: number) {
  return value.length > max ? `${value.slice(0, max).trim()}…` : value;
}

export function itemHref(kind: string, slug: string) {
  if (kind === "game") return `/game/${slug}`;
  if (kind === "file") return `/file/${slug}/latest`;
  return `/app/${slug}`;
}

export function canonicalHref(kind: string, slug: string) {
  if (kind === "game") return `/game/${slug}`;
  if (kind === "file") return `/file/${slug}/latest`;
  return `/app/${slug}`;
}
