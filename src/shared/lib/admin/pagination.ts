export function paginationPages(
  page: number,
  pages: number,
  compact = false,
): (number | "gap")[] {
  const last = Math.max(1, Math.floor(pages) || 1);
  const current = Math.max(1, Math.min(last, Math.floor(page) || 1));
  if (compact && last > 5) {
    if (current <= 2) return [1, 2, "gap", last];
    if (current >= last - 1) return [1, "gap", last - 1, last];
    return [1, "gap", current, "gap", last];
  }
  if (last <= 7) return Array.from({ length: last }, (_, index) => index + 1);
  if (current <= 4) return [1, 2, 3, 4, 5, "gap", last];
  if (current >= last - 3)
    return [1, "gap", last - 4, last - 3, last - 2, last - 1, last];
  return [1, "gap", current - 1, current, current + 1, "gap", last];
}
export function paginationHref(
  source: string,
  page: number,
  parameter = "page",
) {
  const url = new URL(source, "https://pagination.local");
  url.searchParams.set(parameter, String(page));
  return `${url.pathname}${url.search}${url.hash}`;
}
export function requestedPage(value: string, pages: number): number | null {
  if (!/^\d+$/.test(value.trim())) return null;
  const page = Number(value);
  return Number.isSafeInteger(page) && page >= 1 && page <= pages ? page : null;
}
