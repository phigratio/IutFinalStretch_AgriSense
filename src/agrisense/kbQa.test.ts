import { describe, expect, it } from "vitest";
import { isKbQuestion } from "./kbQa.js";

describe("isKbQuestion", () => {
  it("routes Bengali crop-symptom advice to factual retrieval", () => {
    expect(isKbQuestion("আলুর পাতায় কালচে দাগ দেখা দিলে কী করব")).toBe(true);
  });

  it("routes an English symptom plus action question to factual retrieval", () => {
    expect(isKbQuestion("Potato leaves have black spots, what should I do?")).toBe(true);
    expect(isKbQuestion("Potato leaves have black spots, what should I do")).toBe(true);
  });

  it("keeps short generic next-step requests in the planning workflow", () => {
    expect(isKbQuestion("What should I do next?")).toBe(false);
    expect(isKbQuestion("এখন কী করব?")).toBe(false);
    expect(isKbQuestion("পরবর্তী ধাপ")).toBe(false);
  });

  it("keeps crop-selection questions in the planning workflow", () => {
    expect(isKbQuestion("Which crop should I plant?")).toBe(false);
    expect(isKbQuestion("কোন ফসল চাষ করব?")).toBe(false);
  });
});
