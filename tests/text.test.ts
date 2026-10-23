import { describe, expect, it } from "vitest";
import {
  countGraphemes,
  countPostCharacters,
  extractHashtags,
  extractMentions,
} from "../src/lib/utils/text";

describe("character counting", () => {
  it("counts simple ASCII", () => {
    expect(countPostCharacters("hello")).toBe(5);
  });

  it("counts emoji as grapheme clusters", () => {
    expect(countGraphemes("👩‍💻")).toBe(1);
  });

  it("weights URLs as 23", () => {
    const n = countPostCharacters("see https://example.com/very/long/path ok");
    // "see " (4) + 23 + " ok" (3) = 30
    expect(n).toBe(30);
  });

  it("extracts tags and mentions", () => {
    expect(extractHashtags("hi #Food #water")).toEqual(["food", "water"]);
    expect(extractMentions("hey @River_Coop")).toEqual(["river_coop"]);
  });
});
