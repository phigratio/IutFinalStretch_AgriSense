import { type FormEvent, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import type {
  AgriSenseMessageResult,
  ContextBundle,
  CropRecommendation,
  IntakeProfile,
  ScenarioDeltas,
  ScenarioSimulationResult,
  SeasonPlanTask,
  TraceEvent,
} from "../../api/agrisense.js";
import FarmWeatherMap from "../common/FarmWeatherMap.js";
import { BoxIcon, CalendarIcon, SearchIcon } from "../../icons/index.js";
import Metric from "./Metric.js";
import type { ViewStage } from "./types.js";
import {
  formatDate,
  formatInputTotal,
  formatMoney,
  marketplaceUrlForInput,
  shortId,
  signedMoney,
  sumTaskCosts,
} from "./utils.js";

export function StageContent({
  activeStage,
  profile,
  missingFields,
  result,
  activePlan,
  context,
  scenarioResult,
  loading,
  onSimulateScenario,
}: {
  activeStage: ViewStage;
  profile?: IntakeProfile;
  missingFields: string[];
  result: AgriSenseMessageResult | null;
  activePlan?: AgriSenseMessageResult["seasonPlan"];
  context?: ContextBundle | null;
  scenarioResult: ScenarioSimulationResult | null;
  loading: boolean;
  onSimulateScenario: (message: string, deltas?: ScenarioDeltas) => void;
}) {
  if (activeStage === "intake") return <ProfilePanel profile={profile} missingFields={missingFields} />;
  if (activeStage === "context") return <ContextPanel context={context ?? result?.context ?? null} />;
  if (activeStage === "weather") return <WeatherPanel result={result} />;
  if (activeStage === "evidence") return <EvidencePanel result={result} />;
  if (activeStage === "crop_ranking") return <CropRankings rankings={result?.cropRankings ?? []} />;
  if (activeStage === "season_plan") return activePlan ? <SeasonPlanPanel plan={activePlan} /> : <EmptyStage title="Season Plan" text="Run crop ranking first, then continue into season planning." />;
  if (activeStage === "scheduler") return activePlan ? <FertigationPanel plan={activePlan} /> : <EmptyStage title="Fertigation" text="Run the season plan first to inspect fertilizer and irrigation scheduling." />;
  if (activeStage === "financials") return activePlan ? <FinancialPanel plan={activePlan} /> : <EmptyStage title="Financial Projection" text="Run the season plan first to calculate costs, ROI, profit, and break-even." />;
  if (activeStage === "scenario") return <ScenarioPanel result={scenarioResult} baselineReady={Boolean(activePlan)} loading={loading} onSimulate={onSimulateScenario} />;
  if (activeStage === "trace") return <EmptyStage title="Agent Trace" text="The trace inspector is open on the right side of this workspace." />;

  return (
    <>
      <ProfilePanel profile={profile} missingFields={missingFields} />
      <WeatherPanel result={result} />
      <EvidencePanel result={result} />
      <CropRankings rankings={result?.cropRankings ?? []} />
      {activePlan && (
        <>
          <SeasonPlanPanel plan={activePlan} />
          <FertigationPanel plan={activePlan} />
          <FinancialPanel plan={activePlan} />
          <ScenarioPanel result={scenarioResult} baselineReady={Boolean(activePlan)} loading={loading} onSimulate={onSimulateScenario} />
        </>
      )}
    </>
  );
}

function ScenarioPanel({
  result,
  baselineReady,
  loading,
  onSimulate,
}: {
  result: ScenarioSimulationResult | null;
  baselineReady: boolean;
  loading: boolean;
  onSimulate: (message: string, deltas?: ScenarioDeltas) => void;
}) {
  const [scenarioText, setScenarioText] = useState("What if rainfall drops 30%?");
  const quickScenarios: Array<{ label: string; message: string; deltas: ScenarioDeltas }> = [
    { label: "Rainfall -30%", message: "What if rainfall drops 30%?", deltas: { rainfallPct: -30 } },
    { label: "Budget -40%", message: "What if my budget is cut 40%?", deltas: { budgetPct: -40 } },
    { label: "Price -20%", message: "What if market price falls 20%?", deltas: { pricePct: -20 } },
    { label: "Cost +15%", message: "What if input cost increases 15%?", deltas: { costPct: 15 } },
  ];

  function submit(event: FormEvent) {
    event.preventDefault();
    onSimulate(scenarioText);
  }

  return (
    <section className="rounded-lg border border-gray-200 bg-white p-4 dark:border-gray-800 dark:bg-white/[0.03]">
      <div className="flex flex-col gap-3 lg:flex-row lg:items-start lg:justify-between">
        <div>
          <h2 className="text-sm font-semibold text-gray-900 dark:text-white">Scenario Simulation</h2>
          <p className="mt-1 text-xs text-gray-500 dark:text-gray-400">
            Recalculate the Bangladesh season plan when rainfall, budget, price, input cost, or yield changes.
          </p>
        </div>
        <span className={`rounded-full px-2.5 py-1 text-xs font-semibold ${baselineReady ? "bg-success-50 text-success-600" : "bg-warning-50 text-warning-600"}`}>
          {baselineReady ? "Baseline ready" : "Need plan"}
        </span>
      </div>

      <div className="mt-4 flex flex-wrap gap-2">
        {quickScenarios.map((scenario) => (
          <button
            key={scenario.label}
            type="button"
            disabled={!baselineReady || loading}
            onClick={() => onSimulate(scenario.message, scenario.deltas)}
            className="rounded-lg border border-gray-200 bg-gray-50 px-3 py-2 text-xs font-medium text-gray-700 hover:bg-white disabled:cursor-not-allowed disabled:opacity-50 dark:border-gray-800 dark:bg-white/[0.04] dark:text-gray-200"
          >
            {scenario.label}
          </button>
        ))}
      </div>

      <form onSubmit={submit} className="mt-4 flex flex-col gap-2 sm:flex-row">
        <input
          value={scenarioText}
          onChange={(event) => setScenarioText(event.target.value)}
          placeholder="What if brishti 30% kome?"
          className="h-11 min-w-0 flex-1 rounded-lg border border-gray-200 bg-gray-50 px-3 text-sm text-gray-800 outline-none focus:border-brand-400 focus:ring-2 focus:ring-brand-500/10 dark:border-gray-800 dark:bg-white/[0.03] dark:text-gray-100"
        />
        <button
          type="submit"
          disabled={!baselineReady || loading}
          className="inline-flex h-11 items-center justify-center rounded-lg bg-brand-500 px-4 text-sm font-medium text-white hover:bg-brand-600 disabled:cursor-not-allowed disabled:opacity-50"
        >
          Simulate
        </button>
      </form>

      {!result ? (
        <p className="mt-4 text-sm text-gray-500 dark:text-gray-400">
          Run a complete season plan, then simulate a rainfall or budget shock to see changed numbers.
        </p>
      ) : (
        <div className="mt-5 space-y-4">
          <div className="rounded-lg border border-gray-200 p-3 dark:border-gray-800">
            <div className="flex flex-col gap-2 md:flex-row md:items-start md:justify-between">
              <div>
                <p className="text-sm font-semibold text-gray-900 dark:text-white">{result.scenarioLabel}</p>
                <p className="mt-1 text-xs leading-5 text-gray-500 dark:text-gray-400">{result.recommendation}</p>
              </div>
              <span className={`rounded-full px-2.5 py-1 text-xs font-semibold ${result.comparison.netProfitBdt >= 0 ? "bg-success-50 text-success-600" : "bg-error-50 text-error-600"}`}>
                {result.comparison.netProfitBdt >= 0 ? "+" : ""}{formatMoney(result.comparison.netProfitBdt)}
              </span>
            </div>
          </div>

          <div className="grid gap-3 md:grid-cols-2">
            <ScenarioPlanCard title="Baseline" plan={result.baseline.seasonPlan} weather={result.baseline.weather} />
            <ScenarioPlanCard title="Scenario" plan={result.scenario.seasonPlan} weather={result.scenario.weather} />
          </div>

          <div className="overflow-hidden rounded-lg border border-gray-200 dark:border-gray-800">
            <div className="grid grid-cols-[minmax(130px,1fr)_120px] border-b border-gray-200 bg-gray-50 px-3 py-2 text-xs font-semibold text-gray-500 dark:border-gray-800 dark:bg-white/[0.04]">
              <div>Changed value</div>
              <div className="text-right">Delta</div>
            </div>
            {[
              ["7-day rainfall", `${result.comparison.rainfall7dMm >= 0 ? "+" : ""}${result.comparison.rainfall7dMm} mm`],
              ["Revenue", signedMoney(result.comparison.revenueBdt)],
              ["Cost", signedMoney(result.comparison.costBdt)],
              ["Net profit", signedMoney(result.comparison.netProfitBdt)],
              ["ROI", `${result.comparison.roiPct >= 0 ? "+" : ""}${result.comparison.roiPct}%`],
              ["Break-even yield", `${result.comparison.breakEvenYieldKg >= 0 ? "+" : ""}${result.comparison.breakEvenYieldKg} kg`],
              ["Irrigation events", `${result.comparison.irrigationEvents >= 0 ? "+" : ""}${result.comparison.irrigationEvents}`],
              ["Budget surplus", signedMoney(result.comparison.budgetSurplusBdt)],
            ].map(([label, value]) => (
              <div key={label} className="grid grid-cols-[minmax(130px,1fr)_120px] border-b border-gray-100 px-3 py-2 text-sm last:border-0 dark:border-gray-800">
                <div className="text-gray-600 dark:text-gray-300">{label}</div>
                <div className="text-right font-semibold text-gray-900 dark:text-white">{value}</div>
              </div>
            ))}
          </div>

          <div className="rounded-lg border border-gray-200 p-3 dark:border-gray-800">
            <p className="text-xs font-semibold text-gray-900 dark:text-white">Scenario Trace</p>
            <div className="mt-2 space-y-2">
              {result.trace.map((event) => (
                <details key={event.traceId ?? event.toolName} className="rounded-lg bg-gray-50 p-2 dark:bg-white/[0.04]">
                  <summary className="cursor-pointer text-xs font-medium text-gray-800 dark:text-gray-100">
                    {event.toolName}
                  </summary>
                  <pre className="mt-2 max-h-56 overflow-auto whitespace-pre-wrap break-words text-xs text-gray-600 dark:text-gray-300">
                    {JSON.stringify(event.rawResponse, null, 2)}
                  </pre>
                </details>
              ))}
            </div>
          </div>
        </div>
      )}
    </section>
  );
}

function ScenarioPlanCard({ title, plan, weather }: { title: string; plan: ScenarioSimulationResult["baseline"]["seasonPlan"]; weather: ScenarioSimulationResult["baseline"]["weather"] }) {
  return (
    <div className="rounded-lg border border-gray-200 p-3 dark:border-gray-800">
      <p className="text-xs font-semibold uppercase text-gray-500 dark:text-gray-400">{title}</p>
      <div className="mt-3 grid grid-cols-2 gap-2">
        <Metric label="Crop" value={plan.crop} />
        <Metric label="Rain 7d" value={`${weather.daily.slice(0, 7).reduce((sum, day) => sum + day.rainfallMm, 0).toFixed(1)} mm`} />
        <Metric label="Yield" value={`${plan.financials.expectedYieldKg} kg`} />
        <Metric label="Revenue" value={formatMoney(plan.financials.expectedRevenueBdt)} />
        <Metric label="Cost" value={formatMoney(plan.financials.totalCostBdt)} />
        <Metric label="Net" value={formatMoney(plan.financials.netProfitBdt)} />
        <Metric label="ROI" value={`${plan.financials.roiPct}%`} />
        <Metric label="Irrigation" value={plan.schedulerSummary?.irrigationEvents ?? plan.tasks.filter((task) => task.phase === "irrigation").length} />
      </div>
    </div>
  );
}

function ContextPanel({ context }: { context: ContextBundle | null }) {
  if (!context) {
    return <EmptyStage title="Context" text="Context hydration appears after a session, user, farm, or memory lookup is available." />;
  }

  const profile = context.profileSnapshot ?? context.profile;
  return (
    <section className="rounded-lg border border-gray-200 bg-white p-4 dark:border-gray-800 dark:bg-white/[0.03]">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <h2 className="text-sm font-semibold text-gray-900 dark:text-white">Fetched Context</h2>
          <p className="mt-1 text-xs text-gray-500 dark:text-gray-400">
            Cache, profile, prior analyses, mem0 recall, and tenant/hub KB used before agent work.
          </p>
        </div>
        <span className="rounded-full bg-brand-50 px-2.5 py-1 text-xs font-semibold uppercase text-brand-500">
          {context.cache.status}
        </span>
      </div>

      <div className="mt-4 grid grid-cols-2 gap-3 md:grid-cols-4">
        <Metric label="Memory user" value={shortId(context.identity.memoryUserId)} />
        <Metric label="TTL" value={`${Math.round(context.cache.ttlMs / 1000)}s`} />
        <Metric label="Outcomes" value={context.memory.outcomes.length} />
        <Metric label="KB hits" value={context.kbHits.length} />
      </div>

      {profile && (
        <div className="mt-4 grid gap-3 lg:grid-cols-[minmax(0,1fr)_320px]">
          <div className="rounded-lg border border-gray-200 p-3 dark:border-gray-800">
            <p className="text-xs font-semibold text-gray-900 dark:text-white">Profile Snapshot</p>
            <div className="mt-3 grid grid-cols-2 gap-2 md:grid-cols-3">
              <Metric label="Location" value={profile.locationText ?? "n/a"} />
              <Metric label="Soil" value={profile.soilType ?? "n/a"} />
              <Metric label="Water" value={profile.waterAvailability ?? "n/a"} />
              <Metric label="Size" value={profile.sizeAcres ? `${profile.sizeAcres} acres` : "n/a"} />
              <Metric label="Budget" value={profile.budgetBdt ? formatMoney(profile.budgetBdt) : "n/a"} />
              <Metric label="Season" value={profile.targetSeason ?? "n/a"} />
            </div>
          </div>
          <FarmWeatherMap title="Profile Location" profile={profile} className="p-3" />
        </div>
      )}

      {context.priorAnalyses.length > 0 && (
        <div className="mt-4">
          <p className="text-xs font-semibold text-gray-900 dark:text-white">Prior Analyses</p>
          <div className="mt-2 grid gap-2 md:grid-cols-2">
            {context.priorAnalyses.slice(0, 4).map((item) => (
              <div key={item.id} className="rounded-lg border border-gray-200 p-3 dark:border-gray-800">
                <div className="flex items-center justify-between gap-2">
                  <p className="truncate text-xs font-semibold text-gray-900 dark:text-white">{item.title}</p>
                  <span className="text-[11px] capitalize text-gray-500 dark:text-gray-400">{item.kind.replace("_", " ")}</span>
                </div>
                <p className="mt-2 line-clamp-3 text-xs leading-5 text-gray-500 dark:text-gray-400">{item.summary}</p>
              </div>
            ))}
          </div>
        </div>
      )}

      <div className="mt-4 grid gap-3 lg:grid-cols-2">
        <ContextList
          title="mem0 Recall"
          empty="No mem0 memories returned for this context."
          items={context.memory.mem0.map((item) => ({
            id: item.id,
            title: item.title,
            body: item.content,
            meta: item.score ? `score ${item.score.toFixed(2)}` : "mem0",
          }))}
        />
        <ContextList
          title="Knowledge Base"
          empty="No tenant/hub KB hits returned yet."
          items={context.kbHits.map((hit, index) => ({
            id: hit.docKey ?? `kb-${index}`,
            title: hit.source ?? hit.docKey ?? "KB source",
            body: hit.text,
            meta: hit.citation,
          }))}
        />
      </div>

      {context.warnings.length > 0 && (
        <div className="mt-4 rounded-lg border border-warning-500/30 bg-warning-50 p-3 text-xs text-warning-700 dark:bg-warning-500/10 dark:text-warning-400">
          {context.warnings.join(" ")}
        </div>
      )}
    </section>
  );
}

function ContextList({
  title,
  empty,
  items,
}: {
  title: string;
  empty: string;
  items: Array<{ id: string; title: string; body: string; meta: string }>;
}) {
  return (
    <div className="rounded-lg border border-gray-200 p-3 dark:border-gray-800">
      <p className="text-xs font-semibold text-gray-900 dark:text-white">{title}</p>
      {items.length === 0 ? (
        <p className="mt-2 text-xs text-gray-500 dark:text-gray-400">{empty}</p>
      ) : (
        <div className="mt-2 space-y-2">
          {items.slice(0, 4).map((item) => (
            <div key={item.id} className="rounded-lg bg-gray-50 px-3 py-2 dark:bg-white/[0.04]">
              <div className="flex items-center justify-between gap-2">
                <p className="truncate text-xs font-medium text-gray-900 dark:text-white">{item.title}</p>
                <span className="truncate text-[11px] text-gray-400">{item.meta}</span>
              </div>
              <p className="mt-1 line-clamp-3 text-[11px] leading-4 text-gray-500 dark:text-gray-400">{item.body}</p>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

function ProfilePanel({ profile, missingFields }: { profile?: IntakeProfile; missingFields: string[] }) {
  const fields = [
    ["Location", profile?.locationText],
    ["Farm size", profile?.sizeAcres ? `${profile.sizeAcres} acres` : undefined],
    ["Soil", profile?.soilType],
    ["Water", profile?.waterAvailability],
    ["Budget", profile?.budgetBdt ? formatMoney(profile.budgetBdt) : undefined],
    ["Season", profile?.targetSeason],
  ];

  return (
    <section className="rounded-lg border border-gray-200 bg-white p-4 dark:border-gray-800 dark:bg-white/[0.03]">
      <div className="flex items-center justify-between gap-3">
        <div>
          <h2 className="text-sm font-semibold text-gray-900 dark:text-white">Farm Profile</h2>
          <p className="mt-1 text-xs text-gray-500 dark:text-gray-400">
            Required intake fields for Tier 0
          </p>
        </div>
        <span
          className={`rounded-full px-2.5 py-1 text-xs font-medium ${
            missingFields.length === 0
              ? "bg-success-50 text-success-600"
              : "bg-warning-50 text-warning-600"
          }`}
        >
          {missingFields.length === 0 ? "Complete" : `${missingFields.length} missing`}
        </span>
      </div>
      <div className="mt-4 grid grid-cols-2 gap-3 lg:grid-cols-3">
        {fields.map(([label, value]) => (
          <div key={label} className="rounded-lg border border-gray-200 px-3 py-2 dark:border-gray-800">
            <p className="text-xs text-gray-500 dark:text-gray-400">{label}</p>
            <p className="mt-1 truncate text-sm font-medium text-gray-900 dark:text-white">
              {value ?? "Missing"}
            </p>
          </div>
        ))}
      </div>
      {missingFields.length > 0 && (
        <div className="mt-3 flex flex-wrap gap-2">
          {missingFields.map((field) => (
            <span
              key={field}
              className="rounded-full bg-gray-100 px-2.5 py-1 text-xs text-gray-600 dark:bg-white/[0.06] dark:text-gray-300"
            >
              {field}
            </span>
          ))}
        </div>
      )}
      {profile && (profile.latitude !== undefined || profile.longitude !== undefined) && (
        <div className="mt-4">
          <FarmWeatherMap title="Saved Farm Location" profile={profile} />
        </div>
      )}
    </section>
  );
}

function EmptyStage({ title, text }: { title: string; text: string }) {
  return (
    <section className="rounded-lg border border-gray-200 bg-white p-4 dark:border-gray-800 dark:bg-white/[0.03]">
      <h2 className="text-sm font-semibold text-gray-900 dark:text-white">{title}</h2>
      <p className="mt-2 text-sm text-gray-500 dark:text-gray-400">{text}</p>
    </section>
  );
}

function WeatherPanel({ result }: { result: AgriSenseMessageResult | null }) {
  const weather = result?.weather;
  if (!weather) {
    return (
      <section className="rounded-lg border border-gray-200 bg-white p-4 dark:border-gray-800 dark:bg-white/[0.03]">
        <h2 className="text-sm font-semibold text-gray-900 dark:text-white">Weather</h2>
        <p className="mt-2 text-sm text-gray-500 dark:text-gray-400">
          Weather fetch starts after intake is complete.
        </p>
      </section>
    );
  }

  const first = weather.daily[0];
  return (
    <section className="rounded-lg border border-gray-200 bg-white p-4 dark:border-gray-800 dark:bg-white/[0.03]">
      <div className="flex items-center gap-2">
        <SearchIcon width={18} height={18} />
        <h2 className="text-sm font-semibold text-gray-900 dark:text-white">Live Weather</h2>
      </div>
      <div className="mt-3 grid grid-cols-3 gap-3">
        <Metric label="Provider" value={weather.provider} />
        <Metric label="Rain today" value={`${first?.rainfallMm ?? 0} mm`} />
        <Metric label="Temp today" value={`${first?.temperatureMinC ?? 0}-${first?.temperatureMaxC ?? 0}C`} />
        <Metric label="Humidity" value={first?.humidityPct ? `${first.humidityPct}%` : "n/a"} />
        <Metric label="ET0" value={first?.referenceEvapotranspirationMm ? `${first.referenceEvapotranspirationMm} mm` : "n/a"} />
        <Metric label="Soil moisture" value={first?.soilMoisture0To9cm ? `${first.soilMoisture0To9cm}` : "n/a"} />
      </div>
      <p className="mt-3 text-xs text-gray-500 dark:text-gray-400">{weather.locationText}</p>
      <div className="mt-4">
        <FarmWeatherMap
          title="Weather Map"
          profile={result?.farmProfile}
          weather={weather}
          cropLabel={result?.seasonPlan?.crop ?? result?.farmProfile.currentCrop}
        />
      </div>
    </section>
  );
}

function EvidencePanel({ result }: { result: AgriSenseMessageResult | null }) {
  const evidence = result?.retrievedEvidence ?? result?.seasonPlan?.retrievedEvidence ?? [];
  return (
    <section className="rounded-lg border border-gray-200 bg-white p-4 dark:border-gray-800 dark:bg-white/[0.03]">
      <div className="flex items-center gap-2">
        <SearchIcon width={18} height={18} />
        <h2 className="text-sm font-semibold text-gray-900 dark:text-white">Retrieved Evidence</h2>
      </div>
      {evidence.length === 0 ? (
        <p className="mt-2 text-sm text-gray-500 dark:text-gray-400">
          RAG evidence appears after intake and weather are complete.
        </p>
      ) : (
        <div className="mt-3 grid gap-2 md:grid-cols-2">
          {evidence.slice(0, 4).map((item) => (
            <div key={item.id} className="rounded-lg border border-gray-200 p-3 dark:border-gray-800">
              <div className="flex items-center justify-between gap-2">
                <p className="truncate text-xs font-semibold text-gray-900 dark:text-white">{item.title}</p>
                <span className="rounded-full bg-gray-100 px-2 py-0.5 text-[11px] text-gray-600 dark:bg-white/[0.06] dark:text-gray-300">
                  {item.source}
                </span>
              </div>
              <p className="mt-2 line-clamp-3 text-xs leading-5 text-gray-500 dark:text-gray-400">{item.content}</p>
              <p className="mt-2 truncate text-[11px] text-gray-400">{item.citation ?? item.id}</p>
            </div>
          ))}
        </div>
      )}
    </section>
  );
}

function CropRankings({ rankings }: { rankings: CropRecommendation[] }) {
  return (
    <section className="rounded-lg border border-gray-200 bg-white p-4 dark:border-gray-800 dark:bg-white/[0.03]">
      <div className="flex items-center gap-2">
        <BoxIcon width={18} height={18} />
        <h2 className="text-sm font-semibold text-gray-900 dark:text-white">Crop Rankings</h2>
      </div>
      {rankings.length === 0 ? (
        <p className="mt-2 text-sm text-gray-500 dark:text-gray-400">
          Rankings appear after weather and intake are complete.
        </p>
      ) : (
        <div className="mt-4 space-y-3">
          {rankings.map((crop) => (
            <CropRow key={crop.crop} crop={crop} />
          ))}
        </div>
      )}
    </section>
  );
}

function CropRow({ crop }: { crop: CropRecommendation }) {
  return (
    <div className="rounded-lg border border-gray-200 p-3 dark:border-gray-800">
      <div className="flex items-start justify-between gap-3">
        <div>
          <h3 className="text-sm font-semibold capitalize text-gray-900 dark:text-white">{crop.crop}</h3>
          <p className="mt-1 text-xs text-gray-500 dark:text-gray-400">{crop.reasoning}</p>
        </div>
        <span className="rounded-full bg-success-50 px-2.5 py-1 text-xs font-semibold text-success-600">
          {crop.suitabilityScore}/100
        </span>
      </div>
      <div className="mt-3 grid grid-cols-2 gap-2 md:grid-cols-4">
        <Metric label="Water" value={crop.waterNeed} />
        <Metric label="Risk" value={crop.riskLevel} />
        <Metric label="Net" value={formatMoney(crop.netProfitBdt)} />
        <Metric label="ROI" value={`${crop.roiPct}%`} />
      </div>
    </div>
  );
}

function SeasonPlanPanel({ plan }: { plan: NonNullable<AgriSenseMessageResult["seasonPlan"]> }) {
  return (
    <section className="rounded-lg border border-gray-200 bg-white p-4 dark:border-gray-800 dark:bg-white/[0.03]">
      <div className="flex items-start justify-between gap-3">
        <div className="flex items-center gap-2">
          <CalendarIcon width={18} height={18} />
          <div>
            <h2 className="text-sm font-semibold text-gray-900 dark:text-white">Season Plan</h2>
            <p className="mt-1 text-xs text-gray-500 dark:text-gray-400">{plan.reasoning}</p>
          </div>
        </div>
        <span className="rounded-full bg-brand-50 px-2.5 py-1 text-xs font-semibold text-brand-500">
          {plan.crop}
        </span>
      </div>
      <div className="mt-4 grid grid-cols-2 gap-3 md:grid-cols-3">
        <Metric label="Yield" value={`${plan.financials.expectedYieldKg} kg`} />
        <Metric label="Revenue" value={formatMoney(plan.financials.expectedRevenueBdt)} />
        <Metric label="Net profit" value={formatMoney(plan.financials.netProfitBdt)} />
        <Metric label="Cost" value={formatMoney(plan.financials.totalCostBdt)} />
        <Metric label="ROI" value={`${plan.financials.roiPct}%`} />
        <Metric label="Break-even" value={`${plan.financials.breakEvenYieldKg} kg`} />
        <Metric label="Price/kg" value={formatMoney(plan.financials.pricePerKgBdt)} />
        <Metric label="Budget gap" value={formatMoney(plan.financials.budgetSurplusBdt)} />
        <Metric label="Trigger" value={plan.automationTrigger} />
      </div>
      <div className="mt-4 rounded-lg border border-gray-200 p-3 dark:border-gray-800">
        <div className="flex items-center justify-between gap-2">
          <p className="text-xs font-semibold text-gray-900 dark:text-white">Itemized costs</p>
          <p className="text-xs text-gray-500 dark:text-gray-400">{plan.selectedCropReason}</p>
        </div>
        <div className="mt-3 grid gap-2 md:grid-cols-2">
          {plan.financials.costBreakdown.map((item) => (
            <div key={item.category} className="flex items-start justify-between gap-3 rounded-lg bg-gray-50 px-3 py-2 dark:bg-white/[0.04]">
              <div>
                <p className="text-xs font-medium text-gray-900 dark:text-white">{item.label}</p>
                <p className="mt-1 text-[11px] leading-4 text-gray-500 dark:text-gray-400">{item.reasoning}</p>
              </div>
              <p className="shrink-0 text-xs font-semibold text-gray-900 dark:text-white">{formatMoney(item.amountBdt)}</p>
            </div>
          ))}
        </div>
      </div>
      <div className="mt-4 space-y-2">
        {plan.tasks.map((task) => (
          <TaskRow key={`${task.phase}-${task.startDate}`} task={task} crop={plan.crop} />
        ))}
      </div>
    </section>
  );
}

function FertigationPanel({ plan }: { plan: NonNullable<AgriSenseMessageResult["seasonPlan"]> }) {
  const tasks = plan.tasks.filter((task) => task.phase === "fertilizer" || task.phase === "irrigation");
  const summary = plan.schedulerSummary;
  const totals = summary?.fertilizerTotals ?? {};

  return (
    <section className="rounded-lg border border-gray-200 bg-white p-4 dark:border-gray-800 dark:bg-white/[0.03]">
      <div className="flex flex-col gap-3 lg:flex-row lg:items-start lg:justify-between">
        <div>
          <h2 className="text-sm font-semibold text-gray-900 dark:text-white">Fertilizer & Irrigation</h2>
          <p className="mt-1 text-xs text-gray-500 dark:text-gray-400">
            FRG dose scaling, growth-stage timing, crop-water checkpoints, organic alternatives, and forecast warnings.
          </p>
        </div>
        <span className="rounded-full bg-brand-50 px-2.5 py-1 text-xs font-semibold text-brand-500">
          {summary?.cropId ?? plan.crop}
        </span>
      </div>

      <div className="mt-4 grid grid-cols-2 gap-3 md:grid-cols-4">
        <Metric label="Fertilizer cost" value={formatMoney(summary?.totalFertilizerCostBdt ?? sumTaskCosts(tasks, "fertilizer"))} />
        <Metric label="Irrigation cost" value={formatMoney(summary?.totalIrrigationCostBdt ?? sumTaskCosts(tasks, "irrigation"))} />
        <Metric label="Irrigation events" value={summary?.irrigationEvents ?? tasks.filter((task) => task.phase === "irrigation").length} />
        <Metric label="Rain warnings" value={summary?.rainDelayWarnings ?? tasks.filter((task) => task.delayRecommended).length} />
        <Metric label="Fertility" value={`${summary?.fertilityClass ?? "medium"} (${summary?.fertilitySource ?? "default"})`} />
        <Metric label="Urea" value={formatInputTotal(totals, "Urea")} />
        <Metric label="TSP" value={formatInputTotal(totals, "TSP")} />
        <Metric label="MoP" value={formatInputTotal(totals, "MoP")} />
      </div>

      {tasks.length === 0 ? (
        <p className="mt-4 text-sm text-gray-500 dark:text-gray-400">No fertilizer or irrigation tasks are available for this plan.</p>
      ) : (
        <div className="mt-4 overflow-hidden rounded-lg border border-gray-200 dark:border-gray-800">
          <div className="hidden grid-cols-[112px_120px_minmax(180px,1fr)_minmax(180px,1fr)_110px] gap-3 border-b border-gray-200 bg-gray-50 px-3 py-2 text-xs font-semibold text-gray-500 dark:border-gray-800 dark:bg-white/[0.04] dark:text-gray-400 lg:grid">
            <div>Window</div>
            <div>Stage</div>
            <div>Action</div>
            <div>Inputs & Alternatives</div>
            <div className="text-right">Cost</div>
          </div>
          <div className="divide-y divide-gray-200 dark:divide-gray-800">
            {tasks.map((task) => (
              <div key={`${task.phase}-${task.startDate}-${task.title}`} className={`grid gap-3 px-3 py-3 text-sm lg:grid-cols-[112px_120px_minmax(180px,1fr)_minmax(180px,1fr)_110px] ${task.delayRecommended ? "bg-warning-50/70 dark:bg-warning-500/10" : ""}`}>
                <div className="text-xs font-medium text-gray-500 dark:text-gray-400">
                  {formatDate(task.startDate)} - {formatDate(task.endDate)}
                </div>
                <div>
                  <span className={`rounded-full px-2.5 py-1 text-xs font-semibold ${task.phase === "fertilizer" ? "bg-success-50 text-success-700 dark:bg-success-500/15 dark:text-success-400" : "bg-brand-50 text-brand-600 dark:bg-brand-500/15 dark:text-brand-300"}`}>
                    {task.growthStage ?? task.phase}
                  </span>
                  <p className="mt-2 text-[11px] text-gray-500 dark:text-gray-400">{task.source ?? "scheduler"}</p>
                </div>
                <div>
                  <p className="font-semibold text-gray-900 dark:text-white">{task.title}</p>
                  <p className="mt-1 text-xs leading-5 text-gray-500 dark:text-gray-400">{task.description}</p>
                  {task.weatherNote && (
                    <p className="mt-2 rounded-lg border border-warning-500/30 bg-warning-50 px-2 py-1 text-xs font-medium text-warning-700 dark:bg-warning-500/10 dark:text-warning-400">
                      {task.weatherNote}
                    </p>
                  )}
                </div>
                <div className="space-y-2">
                  {(task.inputs ?? []).map((input) => (
                    <div key={`${task.title}-${input.item}`} className="flex items-start justify-between gap-2 rounded-lg bg-gray-50 px-2 py-1.5 text-xs dark:bg-white/[0.04]">
                      <span className="font-medium text-gray-800 dark:text-gray-100">{input.item}</span>
                      <span className="text-right text-gray-600 dark:text-gray-300">
                        {input.quantity} {input.unit}
                        {input.totalCostBdt ? ` · ${formatMoney(input.totalCostBdt)}` : ""}
                      </span>
                    </div>
                  ))}
                  {task.organicAlternative && (
                    <p className="text-xs leading-5 text-gray-500 dark:text-gray-400">{task.organicAlternative}</p>
                  )}
                </div>
                <div className="text-right text-xs font-semibold text-gray-900 dark:text-white">
                  {task.totalCostBdt ? formatMoney(task.totalCostBdt) : "No direct cost"}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {summary?.sources.length ? (
        <p className="mt-3 text-xs text-gray-500 dark:text-gray-400">
          Sources: {summary.sources.join(" · ")}
        </p>
      ) : null}
    </section>
  );
}

function FinancialPanel({ plan }: { plan: NonNullable<AgriSenseMessageResult["seasonPlan"]> }) {
  const financials = plan.financials;
  const invariantOk =
    Math.round(financials.expectedRevenueBdt - financials.totalCostBdt) === Math.round(financials.netProfitBdt);

  return (
    <section className="rounded-lg border border-gray-200 bg-white p-4 dark:border-gray-800 dark:bg-white/[0.03]">
      <div className="flex items-start justify-between gap-3">
        <div>
          <h2 className="text-sm font-semibold text-gray-900 dark:text-white">Financial Projection</h2>
          <p className="mt-1 text-xs text-gray-500 dark:text-gray-400">
            One computed source of truth for yield, revenue, cost, profit, ROI, and break-even.
          </p>
        </div>
        <span
          className={`rounded-full px-2.5 py-1 text-xs font-semibold ${
            invariantOk ? "bg-success-50 text-success-600" : "bg-error-50 text-error-600"
          }`}
        >
          {invariantOk ? "Math consistent" : "Check math"}
        </span>
      </div>
      <div className="mt-4 grid grid-cols-2 gap-3 md:grid-cols-3">
        <Metric label="Expected yield" value={`${financials.expectedYieldKg} kg`} />
        <Metric label="Price/kg" value={formatMoney(financials.pricePerKgBdt)} />
        <Metric label="Revenue" value={formatMoney(financials.expectedRevenueBdt)} />
        <Metric label="Total cost" value={formatMoney(financials.totalCostBdt)} />
        <Metric label="Net profit" value={formatMoney(financials.netProfitBdt)} />
        <Metric label="ROI" value={`${financials.roiPct}%`} />
        <Metric label="Break-even yield" value={`${financials.breakEvenYieldKg} kg`} />
        <Metric label="Budget" value={formatMoney(financials.budgetBdt)} />
        <Metric label="Budget surplus" value={formatMoney(financials.budgetSurplusBdt)} />
      </div>
      <div className="mt-4 rounded-lg border border-gray-200 p-3 dark:border-gray-800">
        <p className="text-xs font-semibold text-gray-900 dark:text-white">Inspectable formula</p>
        <p className="mt-2 text-xs leading-5 text-gray-500 dark:text-gray-400">
          Revenue {formatMoney(financials.expectedRevenueBdt)} - cost {formatMoney(financials.totalCostBdt)} = net profit {formatMoney(financials.netProfitBdt)}.
          ROI = net profit / total cost x 100.
        </p>
      </div>
      <div className="mt-4 grid gap-2 md:grid-cols-2">
        {financials.costBreakdown.map((item) => (
          <div key={item.category} className="flex items-start justify-between gap-3 rounded-lg border border-gray-200 px-3 py-2 dark:border-gray-800">
            <div>
              <p className="text-xs font-medium text-gray-900 dark:text-white">{item.label}</p>
              <p className="mt-1 text-[11px] leading-4 text-gray-500 dark:text-gray-400">{item.reasoning}</p>
            </div>
            <p className="shrink-0 text-xs font-semibold text-gray-900 dark:text-white">{formatMoney(item.amountBdt)}</p>
          </div>
        ))}
      </div>
    </section>
  );
}

function TaskRow({ task, crop }: { task: SeasonPlanTask; crop?: string }) {
  return (
    <div className="grid gap-2 rounded-lg border border-gray-200 p-3 dark:border-gray-800 md:grid-cols-[140px_minmax(0,1fr)_110px]">
      <div className="text-xs font-medium text-gray-500 dark:text-gray-400">
        {formatDate(task.startDate)} - {formatDate(task.endDate)}
      </div>
      <div>
        <p className="text-sm font-semibold text-gray-900 dark:text-white">{task.title}</p>
        <p className="mt-1 text-xs leading-5 text-gray-500 dark:text-gray-400">{task.description}</p>
        {task.inputs && task.inputs.length > 0 && (
          <div className="mt-2 flex flex-wrap gap-2">
            {task.inputs.map((input) => (
              <Link
                key={`${task.title}-${input.item}`}
                to={marketplaceUrlForInput(input.item, input.quantity, input.unit, crop)}
                className="rounded-md border border-success-200 bg-success-50 px-2 py-1 text-xs font-medium text-success-700 hover:bg-success-100 dark:border-success-500/20 dark:bg-success-500/10 dark:text-success-300"
              >
                {input.item}: {input.quantity} {input.unit}
              </Link>
            ))}
          </div>
        )}
        {task.weatherNote && (
          <p className="mt-1 text-xs font-medium leading-5 text-warning-700 dark:text-warning-400">{task.weatherNote}</p>
        )}
        <p className="mt-1 text-xs leading-5 text-gray-500 dark:text-gray-400">{task.reasoning}</p>
      </div>
      <div className="text-right text-xs text-gray-600 dark:text-gray-300">
        {task.quantity ? `${task.quantity} ${task.unit ?? ""}` : task.phase}
        {task.totalCostBdt ? <div className="mt-1 font-semibold">{formatMoney(task.totalCostBdt)}</div> : null}
      </div>
    </div>
  );
}

export function TracePanel({ trace }: { trace: TraceEvent[] }) {
  const visibleTrace = useMemo(() => trace.slice().reverse(), [trace]);

  return (
    <aside className="rounded-lg border border-gray-200 bg-white dark:border-gray-800 dark:bg-white/[0.03]">
      <div className="border-b border-gray-200 px-4 py-3 dark:border-gray-800">
        <h2 className="text-sm font-semibold text-gray-900 dark:text-white">Agent Trace</h2>
        <p className="mt-1 text-xs text-gray-500 dark:text-gray-400">
          Tool calls, parameters, raw returns
        </p>
      </div>
      <div className="custom-scrollbar max-h-[680px] space-y-2 overflow-y-auto p-3">
        {visibleTrace.length === 0 ? (
          <p className="text-sm text-gray-500 dark:text-gray-400">No trace events yet.</p>
        ) : (
          visibleTrace.map((event, index) => (
            <details
              key={`${event.toolName}-${index}`}
              className="rounded-lg border border-gray-200 bg-gray-50 p-3 dark:border-gray-800 dark:bg-white/[0.03]"
            >
              <summary className="cursor-pointer text-xs font-semibold text-gray-800 dark:text-gray-100">
                {event.status === "error" ? "error" : event.kind} · {event.toolName} · {event.latencyMs}ms
              </summary>
              <pre className="mt-3 max-h-72 overflow-auto whitespace-pre-wrap break-words text-xs leading-5 text-gray-700 dark:text-gray-300">
                {JSON.stringify(event, null, 2)}
              </pre>
            </details>
          ))
        )}
      </div>
    </aside>
  );
}
