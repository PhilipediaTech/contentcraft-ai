import { describe, expect, it } from "vitest";
import { checkDraft, readingEase } from "@/lib/checks";
import { diffWords } from "@/lib/diff";

const rebuild = (parts, kind) => parts.filter((part) => part.kind !== kind).map((part) => part.text).join("");

describe("comparing texts", () => {
  it("marks what was cut and added", () => {
    expect(diffWords("the big cat sat", "the small cat sat")).toEqual([
      { kind: "same", text: "the " }, { kind: "cut", text: "big " }, { kind: "add", text: "small " }, { kind: "same", text: "cat sat" },
    ]);
  });
  it("can always rebuild both texts", () => {
    const pairs = [["", "new"], ["old", ""], ["a b c d", "d c b a"], ["same", "same"], ["one\n\ntwo", "one two\n"], ["a ".repeat(3000), "b ".repeat(3000)]];
    for (const [before, after] of pairs) {
      const parts = diffWords(before, after);
      expect(rebuild(parts, "add")).toBe(before);
      expect(rebuild(parts, "cut")).toBe(after);
    }
  });
});

describe("checks", () => {
  const failing = (...args) => checkDraft(...args).filter((check) => !check.ok).map((check) => check.text).join(" | ");
  it("finds notes left in brackets, but not links", () => {
    expect(failing("social", "Hi [first name], see [this](https://a.example)")).toContain("1 note in");
    expect(failing("social", "See [this](https://a.example)")).toBe("");
  });
  it("knows each format", () => {
    expect(failing("email", "Hello")).toContain("No subject");
    expect(failing("email", `Subject: ${"x".repeat(61)}\n\nHi`)).toContain("61 characters");
    expect(failing("blog", "Text")).toContain("No title");
    expect(failing("social", "a".repeat(3001))).toContain("Too long");
    expect(failing("social", "#a #b #c #d #e #f")).toContain("6 hashtags");
  });
  it("points out words the person avoids, as whole words", () => {
    expect(failing("social", "Unlock it", "unlock, (odd")).toContain("unlock");
    expect(failing("social", "Unlocked", "unlock")).toBe("");
  });
  it("scores easy writing above hard writing", () => {
    const easy = "The cat sat on the mat. It was a warm day. ".repeat(4);
    const hard = "Organisational interdependencies necessitate comprehensive reconsideration of infrastructural responsibilities. ".repeat(5);
    expect(readingEase(easy)).toBeGreaterThan(80);
    expect(readingEase(hard)).toBeLessThan(20);
    expect(readingEase("Too short.")).toBe(null);
  });
});
