/**
 * Shared query_knowledge_base tool. Every agent calls the same LangGraph:
 * tenant -> global -> approved Bangladesh government web -> local-office refusal.
 */

import type { SupportedLanguage } from "../language/localization.js";
import type { KbHit } from "../kb/vectorKb.js";
import type { RetrievedEvidence } from "../agrisense/types.js";
import {
  knowledgeAnswerer,
  type KnowledgeAnswerer,
  type KnowledgeGraphStep,
  type KnowledgeSourceLayer,
} from "../agrisense/knowledgeGraph.js";

export interface QueryKbOptions {
  tenantId?: string;
  tenantIds?: string[];
  cropId?: string;
  limit?: number;
  language?: SupportedLanguage;
  sessionId?: string;
  userId?: string;
  purpose?: "answer" | "evidence";
}

export interface KnowledgeResult {
  answered: boolean;
  message: string;
  hits: KbHit[];
  citations: string[];
  evidence: RetrievedEvidence[];
  sourceLayer: KnowledgeSourceLayer;
  steps: KnowledgeGraphStep[];
}

export async function queryKnowledgeBase(
  query: string,
  opts: QueryKbOptions = {},
  answerer: KnowledgeAnswerer = knowledgeAnswerer,
): Promise<KnowledgeResult> {
  const result = await answerer.answer({
    question: query,
    tenantId: opts.tenantId,
    tenantIds: opts.tenantIds,
    cropId: opts.cropId,
    limit: opts.limit,
    language: opts.language,
    sessionId: opts.sessionId,
    userId: opts.userId,
    purpose: opts.purpose,
  });
  const hits = result.hits.length ? result.hits : result.evidence.map(evidenceToHit);
  const citations = [...new Set(hits.map((h) => h.citation))];
  return {
    answered: result.answered,
    message: result.message,
    hits,
    citations,
    evidence: result.evidence,
    sourceLayer: result.sourceLayer,
    steps: result.steps,
  };
}

function evidenceToHit(evidence: RetrievedEvidence): KbHit {
  return {
    text: evidence.content,
    score: typeof evidence.metadata?.score === "number" ? evidence.metadata.score : 1,
    docKey: evidence.id,
    title: evidence.title,
    source: evidence.source,
    sourceUrl: evidence.citation,
    citation: evidence.citation ?? `[${evidence.title}]`,
    verificationStatus: "cross_checked",
  };
}
