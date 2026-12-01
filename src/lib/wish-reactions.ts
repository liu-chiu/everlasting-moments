import type { Wish } from "./wedding-api";

export const REACTION_OPTIONS = [
  { id: "heart", emoji: "❤️", label: "Yêu thích" },
  { id: "cheers", emoji: "🥂", label: "Chúc mừng" },
  { id: "touched", emoji: "🥹", label: "Xúc động" },
  { id: "bouquet", emoji: "💐", label: "Gửi hoa" },
] as const;

export type ReactionId = (typeof REACTION_OPTIONS)[number]["id"];

export type ReactionEntry = {
  count: number;
  reacted: boolean;
};

export type ReactionSummaryMap = Record<string, Partial<Record<ReactionId, ReactionEntry>>>;

export type ReactionSummaryRow = {
  wish_key: string;
  emoji: string;
  reaction_count: number;
  reacted_by_me: boolean;
};

const VALID_REACTION_IDS = new Set<string>(REACTION_OPTIONS.map((item) => item.id));
const VISITOR_STORAGE_KEY = "lc_reaction_visitor_id";

export function isReactionId(value: string): value is ReactionId {
  return VALID_REACTION_IDS.has(value);
}

/** Derives a stable key for any wish, even legacy rows without an id. */
export function wishKeyFor(wish: Pick<Wish, "id" | "name" | "wish">): string {
  const explicitId = wish.id?.trim();
  if (explicitId) return explicitId.slice(0, 120);

  const normalized = `${wish.name.trim().toLowerCase()}|${wish.wish.trim()}`;
  let hash = 0x811c9dc5;
  for (let i = 0; i < normalized.length; i++) {
    hash ^= normalized.charCodeAt(i);
    hash = Math.imul(hash, 0x01000193);
  }
  return `w_${(hash >>> 0).toString(36)}_${normalized.length.toString(36)}`;
}

export function buildReactionSummaryMap(rows: ReactionSummaryRow[]): ReactionSummaryMap {
  const map: ReactionSummaryMap = {};
  for (const row of rows) {
    if (!row.wish_key || !isReactionId(row.emoji)) continue;
    const existing = map[row.wish_key] ?? {};
    existing[row.emoji] = {
      count: Math.max(0, Number(row.reaction_count) || 0),
      reacted: Boolean(row.reacted_by_me),
    };
    map[row.wish_key] = existing;
  }
  return map;
}

export function applyOptimisticToggle(
  map: ReactionSummaryMap,
  wishKey: string,
  emoji: ReactionId,
): ReactionSummaryMap {
  const currentWish = map[wishKey] ?? {};
  const prev = currentWish[emoji] ?? { count: 0, reacted: false };
  const nextReacted = !prev.reacted;
  const nextCount = Math.max(0, prev.count + (nextReacted ? 1 : -1));

  return {
    ...map,
    [wishKey]: {
      ...currentWish,
      [emoji]: { count: nextCount, reacted: nextReacted },
    },
  };
}

export function applyServerReaction(
  map: ReactionSummaryMap,
  wishKey: string,
  emoji: ReactionId,
  reacted: boolean,
  count: number,
): ReactionSummaryMap {
  const currentWish = map[wishKey] ?? {};
  return {
    ...map,
    [wishKey]: {
      ...currentWish,
      [emoji]: { count: Math.max(0, count), reacted },
    },
  };
}

function generateVisitorId(): string {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return `v_${crypto.randomUUID()}`;
  }
  return `v_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 12)}`;
}

export function getOrCreateVisitorId(): string {
  try {
    const existing = window.localStorage.getItem(VISITOR_STORAGE_KEY)?.trim();
    if (existing && existing.length >= 8 && existing.length <= 80) {
      return existing;
    }
    const created = generateVisitorId();
    window.localStorage.setItem(VISITOR_STORAGE_KEY, created);
    return created;
  } catch {
    return generateVisitorId();
  }
}