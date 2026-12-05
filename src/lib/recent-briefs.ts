const KEY = "briefready.recent";

export type RecentBrief = { id: string; title: string; createdAt: string };

export function readRecent(): RecentBrief[] {
  try {
    const raw = window.localStorage.getItem(KEY);
    const parsed: unknown = raw ? JSON.parse(raw) : [];
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(
      (r): r is RecentBrief =>
        typeof r === "object" &&
        r !== null &&
        typeof (r as RecentBrief).id === "string" &&
        typeof (r as RecentBrief).title === "string" &&
        typeof (r as RecentBrief).createdAt === "string",
    );
  } catch {
    return [];
  }
}

export function addRecent(item: RecentBrief): RecentBrief[] {
  const next = [item, ...readRecent().filter((r) => r.id !== item.id)].slice(0, 12);
  try {
    window.localStorage.setItem(KEY, JSON.stringify(next));
  } catch {
    // Storage unavailable: the brief still has its private link.
  }
  return next;
}

export function removeRecent(id: string): RecentBrief[] {
  const next = readRecent().filter((r) => r.id !== id);
  try {
    window.localStorage.setItem(KEY, JSON.stringify(next));
  } catch {
    // ignore
  }
  return next;
}
