import { describe, expect, it } from "vitest";
import { EmbeddedGroundedPolicyExtractor, validatePolicy } from "./groundedPolicy.js";
import type { RetrievedEvidence } from "./types.js";

const evidence: RetrievedEvidence[] = [{
  id: "kb:frg",
  source: "rag",
  title: "Verified FRG guidance",
  content: "Maize Kharif fertilizer may be reduced by 30 percent.",
  citation: "BARC FRG 2024 p.76",
}];

describe("grounded policy validation", () => {
  it("accepts bounded rules that cite retrieved evidence", () => {
    const result = validatePolicy({
      ranking: [{ crop: "maize", adjustmentPoints: 7, evidenceId: "kb:frg", rationale: "District evidence supports maize." }],
      season: [{ crop: "maize", sowingWindowStart: "11-01", sowingWindowEnd: "11-30", durationDays: 110, evidenceId: "kb:frg" }],
      fertilizer: [{ crop: "maize", nutrient: "urea", quantityMultiplier: 0.7, applicationDayAfterSowing: 52, evidenceId: "kb:frg" }],
    }, {
      evidence,
      sourceLayer: "global",
      crops: ["maize"],
      purpose: "planning",
    });

    expect(result.status).toBe("applied");
    expect(result.acceptedEvidenceIds).toEqual(["kb:frg"]);
    expect(result.fertilizer[0]).toMatchObject({ quantityMultiplier: 0.7, citation: "BARC FRG 2024 p.76" });
  });

  it("rejects uncited, out-of-range, and free-form pesticide dose candidates", () => {
    const result = validatePolicy({
      ranking: [{ crop: "maize", adjustmentPoints: 50, evidenceId: "kb:frg" }],
      fertilizer: [{ crop: "maize", nutrient: "urea", quantityMultiplier: 3, evidenceId: "missing" }],
      pest: [{ crop: "maize", issueName: "Fall armyworm", treatment: "Apply 5 ml/liter", evidenceId: "kb:frg" }],
    }, {
      evidence,
      sourceLayer: "tenant",
      crops: ["maize"],
      purpose: "planning",
    });

    expect(result.status).toBe("no-applicable-evidence");
    expect(result.rejected).toHaveLength(3);
  });

  it("supports deterministic embedded policy blocks for offline operation", async () => {
    const extractor = new EmbeddedGroundedPolicyExtractor();
    const result = await extractor.extract({
      evidence: [{
        ...evidence[0]!,
        content: "```agrisense-policy\n{\"ranking\":[{\"crop\":\"maize\",\"adjustmentPoints\":5}]}\n```",
      }],
      sourceLayer: "tenant",
      crops: ["maize"],
      district: "Gazipur",
      purpose: "planning",
    });

    expect(result.ranking[0]?.evidenceId).toBe("kb:frg");
    expect(result.ranking[0]?.adjustmentPoints).toBe(5);
  });
});
