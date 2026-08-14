import { CallbackHandler } from "@langfuse/langchain";
import { END, START, StateGraph, StateSchema } from "@langchain/langgraph";
import { z } from "zod";
import type { SupportedLanguage } from "../language/localization.js";
import { HUB } from "../kb/tenancy.js";
import { searchGlobalKB, searchTenantKB, type KbHit } from "../kb/vectorKb.js";
import { generateGroundedAnswer, hitToEvidence, refusalMessage } from "./kbQa.js";
import {
  governmentWebSearcher,
  type GovernmentWebResult,
  type GovernmentWebSearcher,
} from "./governmentWebSearch.js";
import type { RetrievedEvidence } from "./types.js";

export const KNOWLEDGE_MIN_SCORE = 0.3;

export type KnowledgeSourceLayer = "tenant" | "global" | "government-web" | "refusal";

export interface KnowledgeGraphStep {
  node: string;
  status: "success" | "error";
  latencyMs: number;
  input: Record<string, unknown>;
  output: Record<string, unknown>;
  errorMessage?: string;
}

export interface KnowledgeGraphInput {
  question: string;
  tenantId?: string;
  tenantIds?: string[];
  cropId?: string;
  limit?: number;
  purpose?: "answer" | "evidence";
  language?: SupportedLanguage;
  sessionId?: string;
  userId?: string;
}

export interface KnowledgeGraphResult {
  answered: boolean;
  message: string;
  evidence: RetrievedEvidence[];
  hits: KbHit[];
  sourceLayer: KnowledgeSourceLayer;
  steps: KnowledgeGraphStep[];
}

export interface KnowledgeGraphDependencies {
  searchTenant(question: string, tenantId: string, options?: { cropId?: string; limit?: number }): Promise<KbHit[]>;
  searchGlobal(question: string, options?: { cropId?: string; limit?: number }): Promise<KbHit[]>;
  searchGovernment: GovernmentWebSearcher;
  generateAnswer(question: string, hits: KbHit[], language?: SupportedLanguage): Promise<string | null>;
}

const defaultDependencies: KnowledgeGraphDependencies = {
  searchTenant: (question, tenantId, options) => searchTenantKB(question, {
    tenantId,
    cropId: options?.cropId,
    limit: options?.limit ?? 5,
  }),
  searchGlobal: (question, options) => searchGlobalKB(question, {
    cropId: options?.cropId,
    limit: options?.limit ?? 5,
  }),
  searchGovernment: governmentWebSearcher,
  generateAnswer: generateGroundedAnswer,
};

const KnowledgeState = new StateSchema({
  question: z.string(),
  tenantId: z.string().optional(),
  tenantIds: z.array(z.string()),
  cropId: z.string().optional(),
  limit: z.number().int().min(1).max(25),
  purpose: z.enum(["answer", "evidence"]),
  language: z.enum(["en", "bn", "banglish"]).optional(),
  hits: z.array(z.custom<KbHit>()),
  answer: z.string().optional(),
  evidence: z.array(z.custom<RetrievedEvidence>()),
  sourceLayer: z.enum(["tenant", "global", "government-web", "refusal"]).optional(),
  webResult: z.custom<GovernmentWebResult>().nullable(),
  steps: z.array(z.custom<KnowledgeGraphStep>()),
});

function relevant(hits: KbHit[]): KbHit[] {
  return hits.filter((hit) => hit.score >= KNOWLEDGE_MIN_SCORE);
}

function successStep(
  node: string,
  startedAt: number,
  input: Record<string, unknown>,
  output: Record<string, unknown>,
): KnowledgeGraphStep {
  return { node, status: "success", latencyMs: Date.now() - startedAt, input, output };
}

function formatKbAnswer(answer: string, hits: KbHit[]): string {
  const citations = [...new Set(hits.map((hit) => hit.citation).filter(Boolean))].join("  ");
  return citations ? `${answer}\n\n📚 ${citations}` : answer;
}

function formatWebAnswer(result: GovernmentWebResult): string {
  const citations = result.sources.map((source) => `[${source.title}](${source.url})`).join(" · ");
  return citations ? `${result.answer}\n\n🔗 ${citations}` : result.answer;
}

export function createKnowledgeGraph(dependencies: KnowledgeGraphDependencies = defaultDependencies) {
  const tenantRetrieve: typeof KnowledgeState.Node = async (state) => {
    const startedAt = Date.now();
    const tenantIds = [...new Set([
      ...state.tenantIds,
      ...(state.tenantId ? [state.tenantId] : []),
    ].filter((tenantId) => tenantId !== HUB))];
    const results = await Promise.all(tenantIds.map((tenantId) =>
      dependencies.searchTenant(state.question, tenantId, {
        cropId: state.cropId,
        limit: state.limit,
      })));
    const hits = relevant(results.flat())
      .sort((left, right) => right.score - left.score)
      .filter((hit, index, all) => all.findIndex((candidate) =>
        (candidate.tenantId ?? "") === (hit.tenantId ?? "")
        && (candidate.docKey ?? candidate.citation) === (hit.docKey ?? hit.citation)) === index)
      .slice(0, state.limit);
    return {
      hits,
      answer: undefined,
      evidence: [],
      sourceLayer: undefined,
      steps: [...state.steps, successStep("tenant.retrieve", startedAt,
        { tenantIds, minScore: KNOWLEDGE_MIN_SCORE },
        { hitCount: hits.length, topScore: hits[0]?.score ?? 0, searchedTenantCount: tenantIds.length })],
    };
  };

  const tenantAnswer: typeof KnowledgeState.Node = async (state) => {
    const startedAt = Date.now();
    try {
      if (state.purpose === "evidence") {
        return {
          answer: `Retrieved ${state.hits.length} verified tenant knowledge item(s).`,
          evidence: state.hits.map(hitToEvidence),
          sourceLayer: "tenant" as const,
          steps: [...state.steps, successStep("tenant.answer", startedAt,
            { hitCount: state.hits.length, purpose: state.purpose }, { grounded: true })],
        };
      }
      const answer = await dependencies.generateAnswer(state.question, state.hits, state.language);
      return {
        answer: answer ? formatKbAnswer(answer, state.hits) : undefined,
        evidence: answer ? state.hits.map(hitToEvidence) : [],
        sourceLayer: answer ? "tenant" as const : undefined,
        steps: [...state.steps, successStep("tenant.answer", startedAt,
          { hitCount: state.hits.length }, { grounded: Boolean(answer) })],
      };
    } catch (error) {
      return {
        answer: undefined,
        evidence: [],
        sourceLayer: undefined,
        steps: [...state.steps, {
          node: "tenant.answer", status: "error", latencyMs: Date.now() - startedAt,
          input: { hitCount: state.hits.length }, output: { grounded: false },
          errorMessage: (error as Error).message,
        }],
      };
    }
  };

  const globalRetrieve: typeof KnowledgeState.Node = async (state) => {
    const startedAt = Date.now();
    const hits = relevant(await dependencies.searchGlobal(state.question, {
      cropId: state.cropId,
      limit: state.limit,
    }));
    return {
      hits,
      answer: undefined,
      evidence: [],
      sourceLayer: undefined,
      steps: [...state.steps, successStep("global.retrieve", startedAt,
        { minScore: KNOWLEDGE_MIN_SCORE },
        { hitCount: hits.length, topScore: hits[0]?.score ?? 0 })],
    };
  };

  const globalAnswer: typeof KnowledgeState.Node = async (state) => {
    const startedAt = Date.now();
    try {
      if (state.purpose === "evidence") {
        return {
          answer: `Retrieved ${state.hits.length} verified global knowledge item(s).`,
          evidence: state.hits.map(hitToEvidence),
          sourceLayer: "global" as const,
          steps: [...state.steps, successStep("global.answer", startedAt,
            { hitCount: state.hits.length, purpose: state.purpose }, { grounded: true })],
        };
      }
      const answer = await dependencies.generateAnswer(state.question, state.hits, state.language);
      return {
        answer: answer ? formatKbAnswer(answer, state.hits) : undefined,
        evidence: answer ? state.hits.map(hitToEvidence) : [],
        sourceLayer: answer ? "global" as const : undefined,
        steps: [...state.steps, successStep("global.answer", startedAt,
          { hitCount: state.hits.length }, { grounded: Boolean(answer) })],
      };
    } catch (error) {
      return {
        answer: undefined,
        evidence: [],
        sourceLayer: undefined,
        steps: [...state.steps, {
          node: "global.answer", status: "error", latencyMs: Date.now() - startedAt,
          input: { hitCount: state.hits.length }, output: { grounded: false },
          errorMessage: (error as Error).message,
        }],
      };
    }
  };

  const governmentWeb: typeof KnowledgeState.Node = async (state) => {
    const startedAt = Date.now();
    const webResult = await dependencies.searchGovernment.search({
      question: state.question,
      language: state.language,
    });
    const evidence: RetrievedEvidence[] = (webResult?.sources ?? []).map((source, index) => ({
      id: `government-web:${index}`,
      source: "government-web",
      title: source.title,
      content: webResult!.answer,
      citation: source.url,
      metadata: { url: source.url, scope: "bangladesh-government" },
    }));
    return {
      webResult,
      answer: webResult ? formatWebAnswer(webResult) : undefined,
      evidence,
      sourceLayer: webResult ? "government-web" as const : undefined,
      steps: [...state.steps, successStep("government_web.retrieve", startedAt,
        { domainPolicy: "*.gov.bd" },
        { answered: Boolean(webResult), sourceUrls: webResult?.sources.map((source) => source.url) ?? [] })],
    };
  };

  const refuse: typeof KnowledgeState.Node = async (state) => ({
    hits: [],
    webResult: null,
    answer: refusalMessage(state.language),
    evidence: [],
    sourceLayer: "refusal",
    steps: [...state.steps, successStep("contact_local_office", Date.now(), {}, { refused: true })],
  });

  return new StateGraph(KnowledgeState)
    .addNode("tenant_retrieve", tenantRetrieve)
    .addNode("tenant_answer", tenantAnswer)
    .addNode("global_retrieve", globalRetrieve)
    .addNode("global_answer", globalAnswer)
    .addNode("government_web", governmentWeb)
    .addNode("refuse", refuse)
    .addEdge(START, "tenant_retrieve")
    .addConditionalEdges("tenant_retrieve", (state) => state.hits.length ? "tenant_answer" : "global_retrieve", ["tenant_answer", "global_retrieve"])
    .addConditionalEdges("tenant_answer", (state) => state.sourceLayer ? END : "global_retrieve", [END, "global_retrieve"])
    .addConditionalEdges("global_retrieve", (state) => state.hits.length ? "global_answer" : "government_web", ["global_answer", "government_web"])
    .addConditionalEdges("global_answer", (state) => state.sourceLayer ? END : "government_web", [END, "government_web"])
    .addConditionalEdges("government_web", (state) => state.answer ? END : "refuse", [END, "refuse"])
    .addEdge("refuse", END)
    .compile({ name: "agrisense-tenant-global-government-knowledge" });
}

export interface KnowledgeAnswerer {
  answer(input: KnowledgeGraphInput): Promise<KnowledgeGraphResult>;
}

export function createKnowledgeAnswerer(
  dependencies: KnowledgeGraphDependencies = defaultDependencies,
): KnowledgeAnswerer {
  const graph = createKnowledgeGraph(dependencies);
  return {
    async answer(input) {
      const callbacks = process.env.LANGFUSE_PUBLIC_KEY && process.env.LANGFUSE_SECRET_KEY
        ? [new CallbackHandler({
          sessionId: input.sessionId,
          userId: input.userId,
          tags: ["agrisense", "knowledge-graph", "tenant-global-government"],
          traceMetadata: {
            tenantId: input.tenantId ?? input.tenantIds?.[0] ?? HUB,
            tenantIds: input.tenantIds,
            cropId: input.cropId,
            purpose: input.purpose ?? "answer",
            language: input.language ?? "en",
          },
        })]
        : [];
      const state = await graph.invoke({
        question: input.question,
        tenantId: input.tenantId,
        tenantIds: input.tenantIds ?? [],
        cropId: input.cropId,
        limit: Math.min(Math.max(input.limit ?? 5, 1), 25),
        purpose: input.purpose ?? "answer",
        language: input.language,
        hits: [],
        answer: undefined,
        evidence: [],
        sourceLayer: undefined,
        webResult: null,
        steps: [],
      }, {
        callbacks,
        runName: "agrisense-knowledge-orchestration",
        tags: ["agrisense", "knowledge-graph"],
        metadata: {
          tenantId: input.tenantId ?? input.tenantIds?.[0] ?? HUB,
          tenantIds: input.tenantIds,
          cropId: input.cropId,
          purpose: input.purpose ?? "answer",
          sessionId: input.sessionId,
        },
      });
      return {
        answered: state.sourceLayer !== undefined && state.sourceLayer !== "refusal",
        message: state.answer ?? refusalMessage(input.language),
        evidence: state.evidence,
        hits: state.hits,
        sourceLayer: state.sourceLayer ?? "refusal",
        steps: state.steps,
      };
    },
  };
}

export const knowledgeAnswerer = createKnowledgeAnswerer();
