import { describe, expect, it } from "vitest";
import type { IntakeProfile } from "../agent/intakeSchema.js";
import { buildSeasonPlan, rankCrops } from "./planningEngine.js";
import type { GroundedPlanningPolicy, WeatherForecast } from "./types.js";

const profile = {
  locationText: "Gazipur",
  sizeAcres: 2,
  soilType: "sandy loam",
  waterAvailability: "tubewell",
  budgetBdt: 100000,
  targetSeason: "Rabi",
} as IntakeProfile;

const weather: WeatherForecast = {
  provider: "mock",
  locationText: "Gazipur",
  latitude: 23.9,
  longitude: 90.4,
  daily: Array.from({ length: 7 }, (_, index) => ({
    date: `2026-08-${String(15 + index).padStart(2, "0")}`,
    rainfallMm: 2,
    temperatureMinC: 20,
    temperatureMaxC: 29,
  })),
  raw: {},
};

const policy: GroundedPlanningPolicy = {
  sourceLayer: "tenant",
  status: "applied",
  ranking: [{ crop: "maize", adjustmentPoints: 8, evidenceId: "district-1", citation: "Gazipur guide", rationale: "Locally supported" }],
  season: [{ crop: "maize", sowingWindowStart: "11-01", sowingWindowEnd: "11-30", durationDays: 100, evidenceId: "calendar-1", citation: "BARC calendar", rationale: "Published window" }],
  fertilizer: [{ crop: "maize", nutrient: "urea", quantityMultiplier: 0.7, applicationDayAfterSowing: 52, evidenceId: "frg-1", citation: "BARC FRG", rationale: "Explicit 30% reduction" }],
  pest: [],
  acceptedEvidenceIds: ["district-1", "calendar-1", "frg-1"],
  rejected: [],
};

describe("planning engine grounded policy", () => {
  it("applies validated ranking, season, and fertilizer rules while retaining deterministic calculations", () => {
    const baseline = rankCrops(profile, weather, [], 5);
    const ranked = rankCrops(profile, weather, [], 5, policy);
    const baselineMaize = baseline.find((crop) => crop.crop === "maize")!;
    const maize = ranked.find((crop) => crop.crop === "maize")!;
    expect(maize.suitabilityScore).toBe(Math.min(100, baselineMaize.suitabilityScore + 8));
    expect(maize.citations).toContain("Gazipur guide");

    const baselinePlan = buildSeasonPlan(profile, weather, baselineMaize);
    const plan = buildSeasonPlan(profile, weather, maize, { groundedPolicy: policy });
    expect(plan.sowDate).toBe("2026-11-01");
    expect(plan.harvestStartDate).toBe("2027-02-09");
    expect(plan.schedulerSummary!.fertilizerTotals["Urea (basal)"]).toBeLessThan(
      baselinePlan.schedulerSummary!.fertilizerTotals["Urea (basal)"],
    );
    expect(plan.tasks.filter((task) => task.phase === "fertilizer").some((task) => task.source?.includes("BARC FRG"))).toBe(true);
    expect(plan.tasks.filter((task) => task.phase === "fertilizer" && task.startDate === "2026-12-23")).toHaveLength(1);
    expect(plan.financials.totalCostBdt).toBeLessThan(baselinePlan.financials.totalCostBdt);
  });
});
