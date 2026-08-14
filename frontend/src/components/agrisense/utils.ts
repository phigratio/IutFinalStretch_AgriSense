import type {
  AgriSenseMessageResult,
  AgriSenseWorkspace,
  IntakeProfile,
  SeasonPlanTask,
  WorkspaceFarmCard,
  WorkspaceSuggestedAction,
} from "../../api/agrisense.js";
import type { OnboardingProfile } from "../../api/onboarding.js";
import { stageLabels, workflowStages } from "./config.js";
import type { ViewStage } from "./types.js";

export function mapOnboardingToIntake(o: OnboardingProfile): IntakeProfile {
  const location = [o.upazila, o.district].filter(Boolean).join(", ");
  return {
    locationText: location || o.district || undefined,
    // Onboarding stores farm size in decimals (শতক); 100 decimals = 1 acre.
    sizeAcres: o.farmSizeDecimals != null ? Math.round((o.farmSizeDecimals / 100) * 100) / 100 : undefined,
    soilType: o.soilTexture || undefined,
    waterAvailability: o.waterAvailability || undefined,
    budgetBdt: o.budgetBdt ?? undefined,
    targetSeason: o.targetSeason || undefined,
    farmerName: o.fullName || undefined,
    bdappsMobile: o.phone || undefined,
  };
}

/** Which of the six displayed intake fields are still empty. */
export function missingIntakeFields(profile?: IntakeProfile): string[] {
  if (!profile) return ["Location", "Farm size", "Soil", "Water", "Budget", "Season"];
  const missing: string[] = [];
  if (!profile.locationText) missing.push("Location");
  if (profile.sizeAcres == null) missing.push("Farm size");
  if (!profile.soilType) missing.push("Soil");
  if (!profile.waterAvailability) missing.push("Water");
  if (profile.budgetBdt == null) missing.push("Budget");
  if (!profile.targetSeason) missing.push("Season");
  return missing;
}

export function mostCompleteProfile(
  workspaceProfile?: IntakeProfile,
  onboardingProfile?: IntakeProfile | null,
): IntakeProfile | undefined {
  if (!workspaceProfile) return onboardingProfile ?? undefined;
  if (!onboardingProfile) return workspaceProfile;

  const workspaceMissing = missingIntakeFields(workspaceProfile).length;
  const onboardingMissing = missingIntakeFields(onboardingProfile).length;

  if (onboardingMissing < workspaceMissing) return onboardingProfile;
  return workspaceProfile;
}

/** A plain-language message describing the farm, used to run advice from the saved profile. */
export function buildProfileMessage(profile: IntakeProfile): string {
  const parts = [
    profile.locationText ? `location ${profile.locationText}` : "",
    profile.sizeAcres != null ? `${profile.sizeAcres} acres` : "",
    profile.soilType ? `${profile.soilType} soil` : "",
    profile.waterAvailability ? `${profile.waterAvailability} water` : "",
    profile.budgetBdt != null ? `budget ${profile.budgetBdt} BDT` : "",
    profile.targetSeason ? `${profile.targetSeason} season` : "",
  ].filter(Boolean);
  return `My farm: ${parts.join(", ")}. Recommend the most profitable crop with a season plan and cost/profit breakdown.`;
}

export function formatMoney(value: number): string {
  return `৳${new Intl.NumberFormat("en-BD", { maximumFractionDigits: 0 }).format(value)}`;
}

export function signedMoney(value: number): string {
  return `${value >= 0 ? "+" : ""}${formatMoney(value)}`;
}

export function sumTaskCosts(tasks: SeasonPlanTask[], phase: string): number {
  return tasks.filter((task) => task.phase === phase).reduce((sum, task) => sum + (task.totalCostBdt ?? 0), 0);
}

export function marketplaceUrlForInput(item: string, quantity: number, unit: string, crop?: string): string {
  const params = new URLSearchParams({
    itemName: normalizeMarketplaceItem(item),
    quantity: String(quantity),
    unit,
    crop: normalizeMarketplaceCrop(crop ?? item),
  });
  return `/marketplace?${params.toString()}`;
}

export function normalizeMarketplaceItem(item: string): string {
  const normalized = item.toLowerCase();
  if (normalized.includes("urea")) return "Urea fertilizer";
  if (normalized.includes("tsp")) return "TSP fertilizer";
  if (normalized.includes("mop") || normalized.includes("potash")) return "MoP fertilizer";
  return item;
}

export function normalizeMarketplaceCrop(value: string): string {
  const normalized = value.toLowerCase();
  if (normalized.includes("rice") || normalized.includes("aman") || normalized.includes("boro")) return "rice";
  if (normalized.includes("maize")) return "maize";
  if (normalized.includes("mustard")) return "mustard";
  return "rice";
}

export function formatInputTotal(totals: Record<string, number>, label: string): string {
  const match = Object.entries(totals).find(([key]) => key.toLowerCase().includes(label.toLowerCase()));
  return match ? `${match[1]} kg` : "0 kg";
}

export function formatDate(value: string): string {
  return new Intl.DateTimeFormat("en-BD", {
    month: "short",
    day: "numeric",
  }).format(new Date(`${value}T00:00:00Z`));
}

export function shortId(value: string): string {
  return value.slice(0, 8);
}

export function roundCoord(value: number): number {
  return Math.round(value * 1_000_000) / 1_000_000;
}

export function resultFromWorkspace(
  workspace: AgriSenseWorkspace | null,
  selectedFarmId: string | undefined,
  activeStage: ViewStage,
): AgriSenseMessageResult | null {
  const farm = workspace?.farmCards.find((card) => card.farmId === selectedFarmId) ?? workspace?.farmCards[0];
  if (!farm) return null;
  const weatherCard = workspace?.weatherCards.find((card) => card.farmId === farm.farmId);
  const evidenceCard = workspace?.evidenceCards.find((card) => card.farmId === farm.farmId || card.sessionId === farm.sessionId);
  const rankingCard = workspace?.rankingCards.find((card) => card.farmId === farm.farmId || card.sessionId === farm.sessionId);
  const planCard = workspace?.planCards.find((card) => card.farmId === farm.farmId || card.sessionId === farm.sessionId);
  const includeWeather = activeStage !== "intake" && Boolean(weatherCard);
  const includeEvidence = activeStage !== "intake" && activeStage !== "weather" && Boolean(evidenceCard);
  const includeRanking = ["crop_ranking", "season_plan", "scheduler", "financials", "scenario", "trace", "full"].includes(activeStage) && Boolean(rankingCard);
  const includePlan = ["season_plan", "scheduler", "financials", "scenario", "trace", "full"].includes(activeStage) && Boolean(planCard);

  return {
    sessionId: farm.sessionId ?? "",
    farmerId: farm.farmerId,
    farmId: farm.farmId,
    workflowStage: activeStage === "context" || activeStage === "scheduler" || activeStage === "scenario" || activeStage === "trace"
      ? "full"
      : activeStage,
    nextAvailableStages: farm.completion === "complete" ? ["weather", "evidence", "crop_ranking", "season_plan", "financials", "full"] : ["intake"],
    assistantMessage: farm.completion === "complete"
      ? `Loaded saved farm profile for ${farm.profile.locationText ?? "this farm"}. Continue from ${stageLabels[activeStage]}.`
      : `Saved farm profile is missing ${farm.missingFields.join(", ")}.`,
    missingFields: farm.missingFields,
    farmProfile: farm.profile,
    weather: includeWeather ? weatherCard?.weather : undefined,
    retrievedEvidence: includeEvidence ? evidenceCard?.retrievedEvidence : undefined,
    cropRankings: includeRanking ? rankingCard?.cropRankings : undefined,
    seasonPlan: includePlan ? planCard?.seasonPlan : undefined,
    rememberedOutcomes: workspace?.outcomeCards ?? [],
    trace: [],
  };
}

export function chooseWorkspaceFarmId(
  workspace: AgriSenseWorkspace,
  activeStage: ViewStage,
  currentFarmId: string | undefined,
): string | undefined {
  const current = currentFarmId && workspace.farmCards.some((card) => card.farmId === currentFarmId) ? currentFarmId : undefined;
  const byData = (farmIds: Array<string | undefined>) => farmIds.find((id): id is string => Boolean(id && workspace.farmCards.some((card) => card.farmId === id)));
  const completeFarm = workspace.farmCards.find((card) => card.completion === "complete")?.farmId;
  const firstFarm = workspace.farmCards[0]?.farmId;

  if (activeStage === "weather") {
    return byData(workspace.weatherCards.map((card) => card.farmId)) ?? current ?? completeFarm ?? firstFarm;
  }
  if (activeStage === "evidence") {
    return byData(workspace.evidenceCards.map((card) => card.farmId)) ?? byData(workspace.weatherCards.map((card) => card.farmId)) ?? current ?? completeFarm ?? firstFarm;
  }
  if (activeStage === "crop_ranking") {
    return byData(workspace.rankingCards.map((card) => card.farmId)) ?? byData(workspace.evidenceCards.map((card) => card.farmId)) ?? current ?? completeFarm ?? firstFarm;
  }
  if (["season_plan", "scheduler", "financials", "scenario"].includes(activeStage)) {
    return byData(workspace.planCards.map((card) => card.farmId)) ?? byData(workspace.rankingCards.map((card) => card.farmId)) ?? current ?? completeFarm ?? firstFarm;
  }
  return current ?? completeFarm ?? firstFarm;
}

export function actionsForFarm(
  farm: WorkspaceFarmCard,
  hasWeather: boolean,
  hasEvidence: boolean,
): WorkspaceSuggestedAction[] {
  const base = { farmId: farm.farmId, farmerId: farm.farmerId, sessionId: farm.sessionId };
  if (farm.completion === "incomplete") {
    return [{
      id: "complete_intake",
      label: "Complete intake",
      workflowStage: "intake",
      ...base,
      reason: `${farm.missingFields.length} required field(s) missing.`,
    }];
  }
  return [
    {
      id: "run_weather",
      label: hasWeather ? "Refresh weather" : "Fetch weather",
      workflowStage: "weather",
      ...base,
      reason: "Use saved profile to call live weather directly.",
    },
    {
      id: "run_evidence",
      label: hasEvidence ? "Refresh evidence" : "Retrieve evidence",
      workflowStage: "evidence",
      ...base,
      reason: hasWeather ? "Use profile plus weather for RAG retrieval." : "Weather will run first, then evidence retrieval.",
    },
    {
      id: "continue_crop_ranking",
      label: "Continue crop ranking",
      workflowStage: "crop_ranking",
      ...base,
      reason: "Rank crops after weather and evidence are available.",
    },
    {
      id: "run_season_plan",
      label: "Generate season plan",
      workflowStage: "full",
      ...base,
      reason: "Produce dated work, finance math, and scheduler tasks from the ranked plan.",
    },
  ];
}

export function profileSummary(profile: IntakeProfile): string {
  return [
    profile.locationText,
    profile.sizeAcres ? `${profile.sizeAcres} acres` : undefined,
    profile.soilType,
    profile.waterAvailability,
    profile.budgetBdt ? formatMoney(profile.budgetBdt) : undefined,
    profile.targetSeason,
  ].filter(Boolean).join(" · ") || "Saved farm";
}

export function normalizeStage(value: string | null): ViewStage {
  return workflowStages.some((stage) => stage.id === value) ? (value as ViewStage) : "full";
}
