import { propagateAttributes, startActiveObservation } from "@langfuse/tracing";
import { config } from "../config.js";
import type {
  GroundedFertilizerRule,
  GroundedPestRule,
  GroundedPlanningPolicy,
  GroundedPolicyRejection,
  GroundedPolicySourceLayer,
  GroundedRankingRule,
  GroundedSeasonRule,
  RetrievedEvidence,
} from "./types.js";

export interface GroundedPolicyInput {
  evidence: RetrievedEvidence[];
  sourceLayer: GroundedPolicySourceLayer;
  crops: string[];
  district?: string;
  season?: string;
  growthStage?: string;
  purpose: "planning" | "pest-risk";
  sessionId?: string;
  userId?: string;
}

export interface GroundedPolicyExtractor {
  extract(input: GroundedPolicyInput): Promise<GroundedPlanningPolicy>;
}

interface CandidatePolicy {
  ranking?: unknown[];
  season?: unknown[];
  fertilizer?: unknown[];
  pest?: unknown[];
}

type PolicyFetch = (url: string, init: RequestInit) => Promise<{
  ok: boolean;
  status: number;
  text(): Promise<string>;
}>;

const POLICY_PROMPT = `You compile agronomy evidence into machine-readable policy candidates.
Use only explicit statements in the supplied evidence. Never invent a dose, date, crop, issue, or recommendation.
Every candidate MUST name exactly one supplied evidenceId. If evidence is ambiguous, omit the candidate.
Return JSON with arrays named ranking, season, fertilizer, and pest.

Allowed shapes:
- ranking: {crop, adjustmentPoints (-10..10), evidenceId, rationale}. Use only when evidence explicitly supports or warns against that crop for the given district/season.
- season: {crop, sowingWindowStart (MM-DD), sowingWindowEnd (MM-DD), durationDays, evidenceId, rationale}. Omit unknown fields.
- fertilizer: {crop, nutrient (urea|tsp|mop|gypsum|zinc), quantityMultiplier (0.5..1.5), applicationDayAfterSowing (0..180), evidenceId, rationale}. A multiplier is allowed only for an explicit percentage change; do not convert nutrient kg/ha to product weight.
- pest: {crop, issueName, riskAdjustmentPoints (-15..15), prevention, treatment, evidenceId, rationale}. Do not add pesticide dose or concentration. Omit unknown fields.

The application validates every field again and rejects uncited or out-of-range candidates.`;

const defaultFetch: PolicyFetch = (url, init) => fetch(url, init) as unknown as ReturnType<PolicyFetch>;

export class OpenAIGroundedPolicyExtractor implements GroundedPolicyExtractor {
  constructor(
    private readonly apiKey: string,
    private readonly model = config.openaiChatModel,
    private readonly fetchFn: PolicyFetch = defaultFetch,
  ) {}

  async extract(input: GroundedPolicyInput): Promise<GroundedPlanningPolicy> {
    if (!input.evidence.length || input.sourceLayer === "refusal") return emptyPolicy(input.sourceLayer);

    try {
      const candidates = await propagateAttributes({
        traceName: "agrisense-grounded-policy",
        sessionId: input.sessionId,
        userId: input.userId,
        tags: ["agrisense", "grounded-policy", input.purpose, input.sourceLayer],
        metadata: { sourceLayer: input.sourceLayer, purpose: input.purpose },
      }, () => startActiveObservation("grounded-policy.extract", async (span) => {
        const evidencePacket = input.evidence.map((item) => ({
          evidenceId: item.id,
          crop: item.crop,
          citation: item.citation,
          title: item.title,
          content: item.content.slice(0, 6000),
        }));
        const requestBody = {
          purpose: input.purpose,
          crops: input.crops,
          district: input.district,
          season: input.season,
          growthStage: input.growthStage,
          sourceLayer: input.sourceLayer,
          evidence: evidencePacket,
        };
        span.update({ input: requestBody, model: this.model });
        const response = await this.fetchFn("https://api.openai.com/v1/chat/completions", {
          method: "POST",
          headers: {
            "content-type": "application/json",
            authorization: `Bearer ${this.apiKey}`,
          },
          body: JSON.stringify({
            model: this.model,
            messages: [
              { role: "system", content: POLICY_PROMPT },
              { role: "user", content: JSON.stringify(requestBody) },
            ],
            response_format: { type: "json_object" },
            temperature: 0,
          }),
        });
        if (!response.ok) throw new Error(`policy extraction failed: HTTP ${response.status}`);
        const parsed = parseChatJson(await response.text());
        span.update({ output: parsed });
        return parsed;
      }, { asType: "generation" }));
      return validatePolicy(candidates, input);
    } catch {
      return { ...emptyPolicy(input.sourceLayer), status: "extraction-failed" };
    }
  }
}

/** Deterministic extractor for tests and offline operation. It accepts only an explicit fenced policy block. */
export class EmbeddedGroundedPolicyExtractor implements GroundedPolicyExtractor {
  async extract(input: GroundedPolicyInput): Promise<GroundedPlanningPolicy> {
    const candidates: CandidatePolicy = { ranking: [], season: [], fertilizer: [], pest: [] };
    for (const item of input.evidence) {
      const match = item.content.match(/```agrisense-policy\s*([\s\S]*?)```/i);
      if (!match) continue;
      try {
        const parsed = JSON.parse(match[1]!) as CandidatePolicy;
        for (const key of ["ranking", "season", "fertilizer", "pest"] as const) {
          for (const raw of Array.isArray(parsed[key]) ? parsed[key]! : []) {
            if (isRecord(raw)) (candidates[key] as unknown[]).push({ ...raw, evidenceId: item.id });
          }
        }
      } catch {
        // A malformed embedded block is ignored and cannot affect a rule engine.
      }
    }
    return validatePolicy(candidates, input);
  }
}

export class UnavailableGroundedPolicyExtractor implements GroundedPolicyExtractor {
  async extract(input: GroundedPolicyInput): Promise<GroundedPlanningPolicy> {
    const embedded = await new EmbeddedGroundedPolicyExtractor().extract(input);
    return embedded.status === "applied"
      ? embedded
      : { ...embedded, status: input.evidence.length ? "extractor-unavailable" : "no-applicable-evidence" };
  }
}

export function getDefaultGroundedPolicyExtractor(): GroundedPolicyExtractor {
  if (process.env.NODE_ENV === "test") return new UnavailableGroundedPolicyExtractor();
  return config.openaiApiKey
    ? new OpenAIGroundedPolicyExtractor(config.openaiApiKey)
    : new UnavailableGroundedPolicyExtractor();
}

export function validatePolicy(candidates: CandidatePolicy, input: GroundedPolicyInput): GroundedPlanningPolicy {
  const evidenceById = new Map(input.evidence.map((item) => [item.id, item]));
  const allowedCrops = new Set(input.crops.map(normalizeCrop));
  const rejected: GroundedPolicyRejection[] = [];
  const ranking: GroundedRankingRule[] = [];
  const season: GroundedSeasonRule[] = [];
  const fertilizer: GroundedFertilizerRule[] = [];
  const pest: GroundedPestRule[] = [];

  for (const raw of arrayOfRecords(candidates.ranking)) {
    const base = validateBase(raw, "ranking", evidenceById, allowedCrops, rejected);
    const adjustmentPoints = numberInRange(raw.adjustmentPoints, -10, 10);
    if (!base || adjustmentPoints === undefined) {
      if (base) reject(rejected, "ranking", raw, "adjustmentPoints must be between -10 and 10");
      continue;
    }
    ranking.push({ ...base, adjustmentPoints: Math.round(adjustmentPoints) });
  }

  for (const raw of arrayOfRecords(candidates.season)) {
    const base = validateBase(raw, "season", evidenceById, allowedCrops, rejected);
    if (!base) continue;
    const sowingWindowStart = validMonthDay(raw.sowingWindowStart);
    const sowingWindowEnd = validMonthDay(raw.sowingWindowEnd);
    const durationDays = numberInRange(raw.durationDays, 45, 240);
    if (!sowingWindowStart && !sowingWindowEnd && durationDays === undefined) {
      reject(rejected, "season", raw, "no valid sowing window or duration");
      continue;
    }
    if (Boolean(sowingWindowStart) !== Boolean(sowingWindowEnd)) {
      reject(rejected, "season", raw, "sowing window needs both start and end");
      continue;
    }
    season.push({
      ...base,
      sowingWindowStart,
      sowingWindowEnd,
      durationDays: durationDays === undefined ? undefined : Math.round(durationDays),
    });
  }

  const nutrients = new Set(["urea", "tsp", "mop", "gypsum", "zinc"]);
  for (const raw of arrayOfRecords(candidates.fertilizer)) {
    const base = validateBase(raw, "fertilizer", evidenceById, allowedCrops, rejected);
    const nutrient = stringValue(raw.nutrient)?.toLowerCase();
    const quantityMultiplier = numberInRange(raw.quantityMultiplier, 0.5, 1.5);
    const applicationDayAfterSowing = numberInRange(raw.applicationDayAfterSowing, 0, 180);
    if (!base || !nutrient || !nutrients.has(nutrient)) {
      if (base) reject(rejected, "fertilizer", raw, "unsupported nutrient");
      continue;
    }
    if (quantityMultiplier === undefined && applicationDayAfterSowing === undefined) {
      reject(rejected, "fertilizer", raw, "no valid multiplier or application day");
      continue;
    }
    fertilizer.push({
      ...base,
      nutrient: nutrient as GroundedFertilizerRule["nutrient"],
      quantityMultiplier,
      applicationDayAfterSowing: applicationDayAfterSowing === undefined
        ? undefined
        : Math.round(applicationDayAfterSowing),
    });
  }

  for (const raw of arrayOfRecords(candidates.pest)) {
    const base = validateBase(raw, "pest", evidenceById, allowedCrops, rejected);
    const issueName = boundedText(raw.issueName, 120);
    const riskAdjustmentPoints = numberInRange(raw.riskAdjustmentPoints, -15, 15);
    const prevention = boundedText(raw.prevention, 500);
    const treatment = boundedText(raw.treatment, 500);
    if (!base || !issueName) {
      if (base) reject(rejected, "pest", raw, "issueName is required");
      continue;
    }
    if (riskAdjustmentPoints === undefined && !prevention && !treatment) {
      reject(rejected, "pest", raw, "no valid risk or guidance adjustment");
      continue;
    }
    if (containsUnsafeDose(prevention) || containsUnsafeDose(treatment)) {
      reject(rejected, "pest", raw, "free-form pesticide dosage is not allowed");
      continue;
    }
    pest.push({ ...base, issueName, riskAdjustmentPoints, prevention, treatment });
  }

  const acceptedEvidenceIds = [...new Set([
    ...ranking, ...season, ...fertilizer, ...pest,
  ].map((rule) => rule.evidenceId))];
  return {
    sourceLayer: input.sourceLayer,
    status: acceptedEvidenceIds.length ? "applied" : "no-applicable-evidence",
    ranking,
    season,
    fertilizer,
    pest,
    acceptedEvidenceIds,
    rejected,
  };
}

function validateBase(
  raw: Record<string, unknown>,
  category: GroundedPolicyRejection["category"],
  evidenceById: Map<string, RetrievedEvidence>,
  allowedCrops: Set<string>,
  rejected: GroundedPolicyRejection[],
) {
  const crop = stringValue(raw.crop);
  const evidenceId = stringValue(raw.evidenceId);
  const evidence = evidenceId ? evidenceById.get(evidenceId) : undefined;
  if (!crop || !allowedCrops.has(normalizeCrop(crop))) {
    reject(rejected, category, raw, "crop is outside the requested crop set");
    return undefined;
  }
  if (!evidenceId || !evidence) {
    reject(rejected, category, raw, "evidenceId is missing or was not retrieved");
    return undefined;
  }
  return {
    crop: normalizeCrop(crop),
    evidenceId,
    citation: evidence.citation ?? evidence.id,
    rationale: boundedText(raw.rationale, 300) ?? `Supported by ${evidence.title}.`,
  };
}

function parseChatJson(body: string): CandidatePolicy {
  const parsed = JSON.parse(body) as { choices?: Array<{ message?: { content?: string } }> };
  const content = parsed.choices?.[0]?.message?.content;
  if (!content) return {};
  return JSON.parse(content) as CandidatePolicy;
}

function emptyPolicy(sourceLayer: GroundedPolicySourceLayer): GroundedPlanningPolicy {
  return {
    sourceLayer,
    status: "no-applicable-evidence",
    ranking: [],
    season: [],
    fertilizer: [],
    pest: [],
    acceptedEvidenceIds: [],
    rejected: [],
  };
}

function arrayOfRecords(value: unknown): Record<string, unknown>[] {
  return Array.isArray(value) ? value.filter(isRecord) : [];
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return Boolean(value) && typeof value === "object" && !Array.isArray(value);
}

function stringValue(value: unknown): string | undefined {
  return typeof value === "string" && value.trim() ? value.trim() : undefined;
}

function boundedText(value: unknown, max: number): string | undefined {
  const text = stringValue(value);
  return text ? text.slice(0, max) : undefined;
}

function numberInRange(value: unknown, min: number, max: number): number | undefined {
  if (value === undefined || value === null || value === "") return undefined;
  const parsed = typeof value === "number" ? value : Number(value);
  return Number.isFinite(parsed) && parsed >= min && parsed <= max ? parsed : undefined;
}

function validMonthDay(value: unknown): string | undefined {
  const text = stringValue(value);
  if (!text || !/^\d{2}-\d{2}$/.test(text)) return undefined;
  const [month, day] = text.split("-").map(Number);
  const check = new Date(Date.UTC(2024, month! - 1, day));
  return check.getUTCMonth() === month! - 1 && check.getUTCDate() === day ? text : undefined;
}

function containsUnsafeDose(value: string | undefined): boolean {
  return Boolean(value && /\b\d+(?:\.\d+)?\s*(?:mg|g|kg|ml|l\b|lit(?:er|re)s?\b)/i.test(value));
}

function normalizeCrop(value: string): string {
  const normalized = value.trim().toLowerCase().replace(/-/g, "_");
  if (normalized === "rice_t_aman" || normalized === "rice_boro") return "rice";
  return normalized;
}

function reject(
  rejected: GroundedPolicyRejection[],
  category: GroundedPolicyRejection["category"],
  raw: Record<string, unknown>,
  reason: string,
): void {
  rejected.push({ category, evidenceId: stringValue(raw.evidenceId), reason });
}
