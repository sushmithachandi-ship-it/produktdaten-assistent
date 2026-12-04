import { describe, expect, it } from "vitest";
import { chunkPages, emptyPages } from "./pdf";

describe("chunkPages", () => {
  it("keeps the page number of every chunk", () => {
    const chunks = chunkPages(["a ".repeat(1000), "Seite zwei mit genug Text für einen Chunk"]);
    expect(chunks.length).toBeGreaterThan(2);
    expect(chunks.at(-1)).toEqual({ page: 2, content: "Seite zwei mit genug Text für einen Chunk" });
    expect(chunks.every((c) => c.content.length <= 900)).toBe(true);
  });

  it("finds pages without text (scans)", () => {
    expect(emptyPages(["viel Text auf dieser Seite, mehr als dreißig Zeichen", ""])).toEqual([2]);
  });
});
