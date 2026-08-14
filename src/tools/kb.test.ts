import { describe, expect, it } from "vitest";
import type { KnowledgeAnswerer } from "../agrisense/knowledgeGraph.js";
import { queryKnowledgeBase } from "./kb.js";

describe("queryKnowledgeBase shared orchestration adapter", () => {
  it("passes tool context to LangGraph and maps government evidence for legacy callers", async () => {
    let received: Parameters<KnowledgeAnswerer["answer"]>[0] | undefined;
    const answerer: KnowledgeAnswerer = {
      answer: async (input) => {
        received = input;
        return {
          answered: true,
          message: "Official answer",
          evidence: [{
            id: "government-web:0",
            source: "government-web",
            title: "DAE",
            content: "Official advice",
            citation: "https://dae.gov.bd/advice",
          }],
          hits: [],
          sourceLayer: "government-web",
          steps: [{
            node: "government_web.retrieve",
            status: "success",
            latencyMs: 2,
            input: { domainPolicy: "*.gov.bd" },
            output: { answered: true },
          }],
        };
      },
    };

    const result = await queryKnowledgeBase("potato late blight", {
      tenantId: "dist-bogura",
      cropId: "potato",
      purpose: "evidence",
      language: "bn",
      sessionId: "session-1",
      userId: "user-1",
    }, answerer);

    expect(received).toMatchObject({
      question: "potato late blight",
      tenantId: "dist-bogura",
      cropId: "potato",
      purpose: "evidence",
      language: "bn",
      sessionId: "session-1",
      userId: "user-1",
    });
    expect(result.sourceLayer).toBe("government-web");
    expect(result.hits[0]).toMatchObject({
      source: "government-web",
      citation: "https://dae.gov.bd/advice",
      verificationStatus: "cross_checked",
    });
  });
});
