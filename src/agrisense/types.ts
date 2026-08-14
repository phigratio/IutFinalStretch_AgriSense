/**
 * AgriSense core contracts for Tier-0 planning after intake is complete.
 * These are backend response shapes consumed by the API and future UI.
 */
import { type IntakeProfile, type IntakeTraceEvent } from "../agent/intakeSchema.js";
import { type ContextBundle } from "../context/contextService.js";

export interface WeatherDaily {
  date: string;
  rainfallMm: number;
  temperatureMinC: number;
  temperatureMaxC: number;
  humidityPct?: number;
  referenceEvapotranspirationMm?: number;
  soilMoisture0To9cm?: number;
}

export interface WeatherForecast {
  provider: "open-meteo" | "mock";
  locationText: string;
  latitude: number;
  longitude: number;
  daily: WeatherDaily[];
  raw: unknown;
}

export interface CropRecommendation {
  crop: string;
  suitabilityScore: number;
  waterNeed: "low" | "medium" | "high";
  riskLevel: "low" | "medium" | "high";
  expectedYieldKg: number;
  expectedRevenueBdt: number;
  totalCostBdt: number;
  netProfitBdt: number;
  roiPct: number;
  breakEvenYieldKg: number;
  factors: {
    soilFit: number;
    seasonFit: number;
    waterFit: number;
    tempFit: number;
    budgetFit: number;
    evidenceFit?: number;
  };
  reasoning: string;
  citations: string[];
}

export interface CostBreakdownItem {
  category: "land-prep" | "seed" | "fertilizer" | "irrigation" | "pest" | "labor" | "harvest" | "contingency";
  label: string;
  amountBdt: number;
  reasoning: string;
}

export interface FinancialProjection {
  expectedYieldKg: number;
  expectedRevenueBdt: number;
  totalCostBdt: number;
  netProfitBdt: number;
  roiPct: number;
  breakEvenYieldKg: number;
  pricePerKgBdt: number;
  budgetBdt: number;
  budgetSurplusBdt: number;
  costBreakdown: CostBreakdownItem[];
}

export interface RetrievedEvidence {
  id: string;
  source: "seeded-baseline" | "mem0" | "rag" | "government-web";
  title: string;
  content: string;
  citation?: string;
  crop?: string;
  metadata?: Record<string, unknown>;
}

export type GroundedPolicySourceLayer = "tenant" | "global" | "government-web" | "refusal";

export interface GroundedPolicyRuleBase {
  crop: string;
  evidenceId: string;
  citation: string;
  rationale: string;
}

export interface GroundedRankingRule extends GroundedPolicyRuleBase {
  adjustmentPoints: number;
}

export interface GroundedSeasonRule extends GroundedPolicyRuleBase {
  sowingWindowStart?: string;
  sowingWindowEnd?: string;
  durationDays?: number;
}

export interface GroundedFertilizerRule extends GroundedPolicyRuleBase {
  nutrient: "urea" | "tsp" | "mop" | "gypsum" | "zinc";
  quantityMultiplier?: number;
  applicationDayAfterSowing?: number;
}

export interface GroundedPestRule extends GroundedPolicyRuleBase {
  issueName: string;
  riskAdjustmentPoints?: number;
  prevention?: string;
  treatment?: string;
}

export interface GroundedPolicyRejection {
  category: "ranking" | "season" | "fertilizer" | "pest";
  evidenceId?: string;
  reason: string;
}

/**
 * A bounded, source-linked policy compiled from the evidence selected by the
 * tenant -> global -> Bangladesh-government knowledge graph. Rule engines may
 * consume only entries in these validated arrays.
 */
export interface GroundedPlanningPolicy {
  sourceLayer: GroundedPolicySourceLayer;
  status: "applied" | "no-applicable-evidence" | "extractor-unavailable" | "extraction-failed";
  ranking: GroundedRankingRule[];
  season: GroundedSeasonRule[];
  fertilizer: GroundedFertilizerRule[];
  pest: GroundedPestRule[];
  acceptedEvidenceIds: string[];
  rejected: GroundedPolicyRejection[];
}

export interface SeasonPlanTask {
  phase: "land-prep" | "sowing" | "fertilizer" | "irrigation" | "weed" | "pest-check" | "harvest";
  title: string;
  description: string;
  startDate: string;
  endDate: string;
  growthStage?: string;
  organicAlternative?: string;
  inputs?: Array<{
    item: string;
    quantity: number;
    unit: string;
    unitCostBdt?: number;
    totalCostBdt?: number;
  }>;
  source?: string;
  weatherNote?: string;
  delayRecommended?: boolean;
  quantity?: number;
  unit?: string;
  unitCostBdt?: number;
  totalCostBdt?: number;
  reasoning: string;
}

export interface SchedulerSummary {
  cropId?: string;
  fertilityClass: string;
  fertilitySource: string;
  totalFertilizerCostBdt: number;
  totalIrrigationCostBdt: number;
  fertilizerTotals: Record<string, number>;
  irrigationEvents: number;
  rainDelayWarnings: number;
  sources: string[];
}

export interface SeasonPlanResult {
  id?: string;
  crop: string;
  sowDate: string;
  harvestStartDate: string;
  harvestEndDate: string;
  tasks: SeasonPlanTask[];
  financials: FinancialProjection;
  schedulerSummary?: SchedulerSummary;
  reasoning: string;
  selectedCropReason: string;
  sourceTraceIds: string[];
  automationTrigger: string;
  retrievedEvidence: RetrievedEvidence[];
  groundedPolicy?: GroundedPlanningPolicy;
}

export interface ScenarioDeltas {
  rainfallPct?: number;
  budgetPct?: number;
  pricePct?: number;
  costPct?: number;
  yieldPct?: number;
}

export interface ScenarioComparison {
  revenueBdt: number;
  costBdt: number;
  netProfitBdt: number;
  roiPct: number;
  breakEvenYieldKg: number;
  irrigationEvents: number;
  rainfall7dMm: number;
  budgetSurplusBdt: number;
}

export interface ScenarioSimulationResult {
  id?: string;
  sessionId?: string;
  farmId?: string;
  planId?: string;
  scenarioLabel: string;
  deltas: ScenarioDeltas;
  baseline: {
    farmProfile: IntakeProfile;
    weather: WeatherForecast;
    cropRankings: CropRecommendation[];
    seasonPlan: SeasonPlanResult;
  };
  scenario: {
    farmProfile: IntakeProfile;
    weather: WeatherForecast;
    cropRankings: CropRecommendation[];
    seasonPlan: SeasonPlanResult;
  };
  comparison: ScenarioComparison;
  recommendation: string;
  trace: IntakeTraceEvent[];
}

export type MemoryOutcomeKind =
  | "farm_fact"
  | "crop_decision"
  | "financial_result"
  | "risk_warning"
  | "pending_task"
  | "farmer_preference";

export interface MemoryOutcome {
  id: string;
  userId?: string;
  farmerId?: string;
  farmId?: string;
  sessionId?: string;
  planId?: string;
  kind: MemoryOutcomeKind;
  title: string;
  summary: string;
  valueJson: Record<string, unknown>;
  score: number;
  sourceTraceIds: string[];
  createdAt: string;
  updatedAt: string;
}

export interface MemorySessionSummary {
  id: string;
  status: string;
  channel: string;
  selectedCrop?: string;
  summary?: string;
  createdAt: string;
  updatedAt: string;
}

export interface MemoryLookupResult {
  outcomes: MemoryOutcome[];
  sessions: MemorySessionSummary[];
}

export interface WorkspaceFarmCard {
  farmerId: string;
  farmId: string;
  sessionId?: string;
  userId?: string;
  profile: IntakeProfile;
  missingFields: string[];
  completion: "complete" | "incomplete";
  selectedCrop?: string;
  latestPlanId?: string;
  updatedAt: string;
}

export interface WorkspaceSessionCard {
  id: string;
  farmerId?: string;
  farmId?: string;
  status: string;
  channel: string;
  selectedCrop?: string;
  summary?: string;
  updatedAt: string;
}

export interface WorkspaceWeatherCard {
  farmId: string;
  sessionId?: string;
  weather: WeatherForecast;
  rain7dMm: number;
  refreshedAt: string;
}

export interface WorkspaceEvidenceCard {
  sessionId: string;
  farmId?: string;
  count: number;
  retrievedEvidence: RetrievedEvidence[];
  retrievedAt: string;
}

export interface WorkspaceRankingCard {
  sessionId: string;
  farmId?: string;
  cropRankings: CropRecommendation[];
  topCrop?: string;
  rankedAt: string;
}

export interface WorkspacePlanCard {
  sessionId?: string;
  farmId: string;
  planId: string;
  crop: string;
  seasonPlan: SeasonPlanResult;
  generatedAt: string;
}

export interface WorkspaceSuggestedAction {
  id: "complete_intake" | "run_weather" | "run_evidence" | "continue_crop_ranking" | "run_season_plan";
  label: string;
  workflowStage: AgriSenseMessageResult["workflowStage"];
  farmId?: string;
  farmerId?: string;
  sessionId?: string;
  reason: string;
}

export interface AgriSenseWorkspace {
  farmCards: WorkspaceFarmCard[];
  sessionCards: WorkspaceSessionCard[];
  weatherCards: WorkspaceWeatherCard[];
  evidenceCards: WorkspaceEvidenceCard[];
  rankingCards: WorkspaceRankingCard[];
  planCards: WorkspacePlanCard[];
  outcomeCards: MemoryOutcome[];
  suggestedActions: WorkspaceSuggestedAction[];
}

export interface AgriSenseMessageResult {
  sessionId: string;
  farmerId: string;
  farmId: string;
  workflowStage?: "intake" | "weather" | "evidence" | "crop_ranking" | "season_plan" | "financials" | "full";
  nextAvailableStages?: string[];
  assistantMessage: string;
  missingFields: string[];
  farmProfile: IntakeProfile;
  /** True for a KB-grounded Q&A turn (or a refusal): a chat answer that must NOT
   *  overwrite the on-screen plan/ranking. See agrisense/kbQa.ts. */
  answerOnly?: boolean;
  weather?: WeatherForecast;
  retrievedEvidence?: RetrievedEvidence[];
  groundedPolicy?: GroundedPlanningPolicy;
  cropRankings?: CropRecommendation[];
  seasonPlan?: SeasonPlanResult;
  rememberedOutcomes?: MemoryOutcome[];
  memoryTrace?: IntakeTraceEvent[];
  context?: ContextBundle;
  trace: IntakeTraceEvent[];
}
