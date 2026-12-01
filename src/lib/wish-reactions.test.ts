import { describe, expect, it } from "vitest";
import {
  applyOptimisticToggle,
  applyServerReaction,
  buildReactionSummaryMap,
  wishKeyFor,
} from "./wish-reactions";

describe("wishKeyFor", () => {
  it("uses the trimmed wish id when available", () => {
    expect(wishKeyFor({ id: "  lc_123  ", name: "Anh Tuấn", wish: "Chúc mừng" })).toBe("lc_123");
  });

  it("caps explicit ids at 120 characters", () => {
    const longId = "a".repeat(150);
    expect(wishKeyFor({ id: longId, name: "Lan", wish: "Hi" })).toHaveLength(120);
  });

  it("produces a deterministic fallback key for wishes without an id", () => {
    const a = wishKeyFor({ name: "Chị Phương", wish: "Trăm năm hạnh phúc!" });
    const b = wishKeyFor({ name: "  chị phương ", wish: "Trăm năm hạnh phúc!" });
    const c = wishKeyFor({ name: "Anh Tiến", wish: "Trăm năm hạnh phúc!" });
    expect(a).toBe(b);
    expect(a).not.toBe(c);
    expect(a.startsWith("w_")).toBe(true);
  });
});

describe("reaction summary helpers", () => {
  it("builds a summary map and ignores unknown emojis", () => {
    const map = buildReactionSummaryMap([
      { wish_key: "w1", emoji: "heart", reaction_count: 3, reacted_by_me: true },
      { wish_key: "w1", emoji: "cheers", reaction_count: 1, reacted_by_me: false },
      { wish_key: "w1", emoji: "unknown", reaction_count: 9, reacted_by_me: true },
    ]);

    expect(map["w1"]?.heart).toEqual({ count: 3, reacted: true });
    expect(map["w1"]?.cheers).toEqual({ count: 1, reacted: false });
    expect(Object.keys(map["w1"] ?? {})).toEqual(["heart", "cheers"]);
  });

  it("toggles reactions optimistically without dropping below zero", () => {
    const added = applyOptimisticToggle({}, "w1", "heart");
    expect(added["w1"]?.heart).toEqual({ count: 1, reacted: true });

    const removed = applyOptimisticToggle(added, "w1", "heart");
    expect(removed["w1"]?.heart).toEqual({ count: 0, reacted: false });

    const clamped = applyOptimisticToggle({ w1: { heart: { count: 0, reacted: true } } }, "w1", "heart");
    expect(clamped["w1"]?.heart).toEqual({ count: 0, reacted: false });
  });

  it("reconciles server count while preserving sibling reactions", () => {
    const base = {
      w1: {
        heart: { count: 1, reacted: true },
        cheers: { count: 2, reacted: false },
      },
    };
    const updated = applyServerReaction(base, "w1", "heart", true, 5);
    expect(updated["w1"]?.heart).toEqual({ count: 5, reacted: true });
    expect(updated["w1"]?.cheers).toEqual({ count: 2, reacted: false });
  });
});