import { describe, expect, it, vi } from "vitest";
import type { KbHit } from "../kb/vectorKb.js";
import { isBangladeshGovernmentUrl } from "./governmentWebSearch.js";
import { createKnowledgeAnswerer, type KnowledgeGraphDependencies } from "./knowledgeGraph.js";

function hit(scope: "hub" | "tenant", text: string, score = 0.8, tenantId = "dist-gazipur"): KbHit {
  return {
    text,
    score,
    docKey: `${scope}:${text}`,
    scope,
    tenantId: scope === "tenant" ? tenantId : undefined,
    title: text,
    source: scope === "tenant" ? "Gazipur office" : "National KB",
    citation: scope === "tenant" ? "[KB:Gazipur office] (local: dist-gazipur)" : "[KB:National KB]",
    verificationStatus: "verified",
  };
}

function dependencies(input: {
  tenant?: KbHit[];
  global?: KbHit[];
  web?: { answer: string; sources: { title: string; url: string }[] } | null;
  generate?: (hits: KbHit[]) => string | null;
} = {}) {
  const deps: KnowledgeGraphDependencies = {
    searchTenant: vi.fn(async () => input.tenant ?? []),
    searchGlobal: vi.fn(async () => input.global ?? []),
    searchGovernment: { search: vi.fn(async () => input.web ?? null) },
    generateAnswer: vi.fn(async (_question, hits) => input.generate
      ? input.generate(hits)
      : `Answer: ${hits[0]?.text}`),
  };
  return deps;
}

describe("tenant → global → Bangladesh government knowledge graph", () => {
  it("stops after a grounded tenant answer", async () => {
    const deps = dependencies({ tenant: [hit("tenant", "local fertilizer guidance")] });
    const result = await createKnowledgeAnswerer(deps).answer({
      question: "How much fertilizer?",
      tenantId: "dist-gazipur",
      sessionId: "session-1",
    });

    expect(result.sourceLayer).toBe("tenant");
    expect(result.message).toContain("local fertilizer guidance");
    expect(deps.searchGlobal).not.toHaveBeenCalled();
    expect(deps.searchGovernment.search).not.toHaveBeenCalled();
    expect(result.steps.map((step) => step.node)).toEqual(["tenant.retrieve", "tenant.answer"]);
  });

  it("searches every tenant associated with a multi-tenant district", async () => {
    const deps = dependencies();
    deps.searchTenant = vi.fn(async (_question, tenantId) => tenantId === "dhaka-b"
      ? [hit("tenant", "Dhaka B local advice", 0.9, tenantId)]
      : []);
    const result = await createKnowledgeAnswerer(deps).answer({
      question: "local Dhaka advice",
      tenantIds: ["dhaka-a", "dhaka-b"],
      purpose: "evidence",
    });

    expect(deps.searchTenant).toHaveBeenCalledTimes(2);
    expect(result.sourceLayer).toBe("tenant");
    expect(result.evidence[0]?.content).toContain("Dhaka B local advice");
    expect(result.steps[0]?.input.tenantIds).toEqual(["dhaka-a", "dhaka-b"]);
  });

  it("falls through to global when tenant retrieval has no relevant hit", async () => {
    const deps = dependencies({
      tenant: [hit("tenant", "irrelevant", 0.1)],
      global: [hit("hub", "national rice advice")],
    });
    const result = await createKnowledgeAnswerer(deps).answer({
      question: "When should rice be planted?",
      tenantId: "dist-gazipur",
    });

    expect(result.sourceLayer).toBe("global");
    expect(deps.searchGlobal).toHaveBeenCalledOnce();
    expect(deps.searchGovernment.search).not.toHaveBeenCalled();
  });

  it("uses the same hierarchy for evidence-only tools without generating prose", async () => {
    const deps = dependencies({ global: [hit("hub", "verified planning evidence")] });
    const result = await createKnowledgeAnswerer(deps).answer({
      question: "potato planning evidence",
      tenantId: "dist-gazipur",
      cropId: "potato",
      limit: 8,
      purpose: "evidence",
    });

    expect(result.sourceLayer).toBe("global");
    expect(result.evidence).toHaveLength(1);
    expect(deps.generateAnswer).not.toHaveBeenCalled();
    expect(deps.searchGlobal).toHaveBeenCalledWith("potato planning evidence", {
      cropId: "potato",
      limit: 8,
    });
  });

  it("falls through when a vector hit cannot actually ground an answer", async () => {
    const deps = dependencies({
      tenant: [hit("tenant", "similar but insufficient")],
      global: [hit("hub", "global answer")],
      generate: (hits) => hits[0]?.scope === "tenant" ? null : "Grounded globally",
    });
    const result = await createKnowledgeAnswerer(deps).answer({
      question: "Specific question?",
      tenantId: "dist-gazipur",
    });

    expect(result.sourceLayer).toBe("global");
    expect(result.steps.map((step) => step.node)).toEqual([
      "tenant.retrieve", "tenant.answer", "global.retrieve", "global.answer",
    ]);
  });

  it("uses government web search only after both KB scopes miss", async () => {
    const deps = dependencies({
      web: {
        answer: "Government-supported answer",
        sources: [{ title: "DAE", url: "https://dae.gov.bd/advice" }],
      },
    });
    const result = await createKnowledgeAnswerer(deps).answer({
      question: "What is the current official advice?",
      tenantId: "dist-gazipur",
    });

    expect(result.sourceLayer).toBe("government-web");
    expect(result.evidence[0]).toMatchObject({ source: "government-web", citation: "https://dae.gov.bd/advice" });
    expect(result.steps.map((step) => step.node)).toEqual([
      "tenant.retrieve", "global.retrieve", "government_web.retrieve",
    ]);
  });

  it("fails closed with a nearby-office instruction", async () => {
    const result = await createKnowledgeAnswerer(dependencies()).answer({
      question: "Unknown fact?",
      tenantId: "dist-gazipur",
      language: "en",
    });

    expect(result.answered).toBe(false);
    expect(result.sourceLayer).toBe("refusal");
    expect(result.message).toContain("nearby agricultural extension office");
    expect(result.steps.at(-1)?.node).toBe("contact_local_office");
  });
});

describe("Bangladesh government URL guard", () => {
  it("accepts only gov.bd hosts and their subdomains", () => {
    expect(isBangladeshGovernmentUrl("https://dae.gov.bd/page")).toBe(true);
    expect(isBangladeshGovernmentUrl("https://sub.dae.gov.bd/page")).toBe(true);
    expect(isBangladeshGovernmentUrl("https://dae.gov.bd.example.com/page")).toBe(false);
    expect(isBangladeshGovernmentUrl("https://example.com/?next=dae.gov.bd")).toBe(false);
    expect(isBangladeshGovernmentUrl("not-a-url")).toBe(false);
  });
});
