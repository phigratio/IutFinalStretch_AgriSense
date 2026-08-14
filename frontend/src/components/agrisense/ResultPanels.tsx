import { type FormEvent, useMemo, useState } from "react";
import type {
  AgriSenseMessageResult,
  ContextBundle,
  CropRecommendation,
  IntakeProfile,
  ScenarioDeltas,
  ScenarioSimulationResult,
  TraceEvent,
} from "../../api/agrisense.js";
import FarmWeatherMap from "../common/FarmWeatherMap.js";
import { BoxIcon, CalendarIcon, SearchIcon } from "../../icons/index.js";
import Metric from "./Metric.js";
import ReportAccordion from "./ReportAccordion.js";
import ReportTabs from "./ReportTabs.js";
import SeasonTimeline from "./SeasonTimeline.js";
import type { Language, ViewStage } from "./types.js";
import {
  formatDate,
  formatInputTotal,
  formatMoney,
  shortId,
  signedMoney,
  sumTaskCosts,
} from "./utils.js";

const reportCopy: Record<Language, Record<string, string>> = {
  en: {
    farmProfile: "Farm profile",
    intakeHint: "Saved facts used by every recommendation",
    complete: "Complete",
    missing: "missing",
    missingValue: "Missing",
    location: "Location",
    farmSize: "Farm size",
    soil: "Soil",
    water: "Water",
    budget: "Budget",
    season: "Season",
    weather: "Weather",
    weatherEmpty: "Weather starts after the farm profile is complete.",
    liveWeather: "Live weather",
    provider: "Provider",
    rainToday: "Rain today",
    tempToday: "Temperature",
    humidity: "Humidity",
    et0: "ET0",
    soilMoisture: "Soil moisture",
    weatherMap: "Farm weather map",
    ragProof: "RAG proof",
    ragHint: "District-first evidence used by the recommendation",
    sourceCount: "sources",
    ragEmpty: "RAG evidence appears after profile and weather are ready.",
    crops: "Crop recommendations",
    cropsEmpty: "Crop rankings appear after profile and weather are ready.",
    waterNeed: "Water need",
    risk: "Risk",
    netProfit: "Net profit",
    roi: "ROI",
    suitability: "Suitability",
    seasonPlan: "Season execution plan",
    seasonHint: "Filter the calendar by activity or month.",
    yield: "Expected yield",
    revenue: "Revenue",
    totalCost: "Total cost",
    breakEven: "Break-even",
    price: "Price / kg",
    budgetGap: "Budget balance",
    trigger: "Trigger",
    scheduler: "Fertilizer & irrigation detail",
    schedulerHint: "FRG doses, irrigation checkpoints, alternatives, and weather warnings",
    detailedEvents: "scheduled events",
    financials: "Financial projection",
    financialHint: "Revenue, costs, profit, ROI, and break-even from one calculation.",
    mathConsistent: "Math consistent",
    checkMath: "Check math",
    formula: "Calculation",
    costBreakdown: "Detailed cost breakdown",
    costItems: "cost items",
    needRanking: "Run crop ranking first, then generate the season plan.",
    needPlan: "Generate a season plan first to calculate costs and returns.",
  },
  bn: {
    farmProfile: "খামার প্রোফাইল",
    intakeHint: "সব সুপারিশে ব্যবহৃত সংরক্ষিত তথ্য",
    complete: "সম্পূর্ণ",
    missing: "টি অনুপস্থিত",
    missingValue: "অনুপস্থিত",
    location: "অবস্থান",
    farmSize: "জমির আকার",
    soil: "মাটি",
    water: "পানি",
    budget: "বাজেট",
    season: "মৌসুম",
    weather: "আবহাওয়া",
    weatherEmpty: "খামার প্রোফাইল সম্পূর্ণ হলে আবহাওয়া সংগ্রহ শুরু হবে।",
    liveWeather: "লাইভ আবহাওয়া",
    provider: "উৎস",
    rainToday: "আজকের বৃষ্টি",
    tempToday: "তাপমাত্রা",
    humidity: "আর্দ্রতা",
    et0: "ইটি০",
    soilMoisture: "মাটির আর্দ্রতা",
    weatherMap: "খামারের আবহাওয়া মানচিত্র",
    ragProof: "RAG প্রমাণ",
    ragHint: "সুপারিশে ব্যবহৃত জেলা-অগ্রাধিকার তথ্য",
    sourceCount: "টি উৎস",
    ragEmpty: "প্রোফাইল ও আবহাওয়া প্রস্তুত হলে RAG প্রমাণ দেখা যাবে।",
    crops: "ফসলের সুপারিশ",
    cropsEmpty: "প্রোফাইল ও আবহাওয়া প্রস্তুত হলে ফসল র‍্যাংকিং দেখা যাবে।",
    waterNeed: "পানির চাহিদা",
    risk: "ঝুঁকি",
    netProfit: "নিট লাভ",
    roi: "আরওআই",
    suitability: "উপযোগিতা",
    seasonPlan: "মৌসুম বাস্তবায়ন পরিকল্পনা",
    seasonHint: "কাজের ধরন বা মাস অনুযায়ী ক্যালেন্ডার দেখুন।",
    yield: "সম্ভাব্য ফলন",
    revenue: "আয়",
    totalCost: "মোট খরচ",
    breakEven: "ব্রেক-ইভেন",
    price: "প্রতি কেজির দাম",
    budgetGap: "বাজেট অবশিষ্ট",
    trigger: "ট্রিগার",
    scheduler: "সার ও সেচের বিস্তারিত",
    schedulerHint: "FRG মাত্রা, সেচ, বিকল্প উপকরণ ও আবহাওয়া সতর্কতা",
    detailedEvents: "টি নির্ধারিত কাজ",
    financials: "আর্থিক প্রক্ষেপণ",
    financialHint: "একটি হিসাব থেকে আয়, খরচ, লাভ, আরওআই ও ব্রেক-ইভেন।",
    mathConsistent: "হিসাব সঠিক",
    checkMath: "হিসাব দেখুন",
    formula: "হিসাবের সূত্র",
    costBreakdown: "বিস্তারিত খরচ",
    costItems: "টি খরচের খাত",
    needRanking: "আগে ফসল র‍্যাংকিং চালিয়ে মৌসুম পরিকল্পনা তৈরি করুন।",
    needPlan: "খরচ ও লাভ হিসাবের আগে মৌসুম পরিকল্পনা তৈরি করুন।",
  },
  banglish: {
    farmProfile: "Khamar profile",
    intakeHint: "Recommendation-e use kora saved information",
    complete: "Complete",
    missing: "missing",
    missingValue: "Missing",
    location: "Location",
    farmSize: "Jomir size",
    soil: "Mati",
    water: "Pani",
    budget: "Budget",
    season: "Moushum",
    weather: "Weather",
    weatherEmpty: "Khamar profile complete hole weather collect hobe.",
    liveWeather: "Live weather",
    provider: "Source",
    rainToday: "Aajker brishti",
    tempToday: "Temperature",
    humidity: "Humidity",
    et0: "ET0",
    soilMoisture: "Matir moisture",
    weatherMap: "Khamar weather map",
    ragProof: "RAG proof",
    ragHint: "Recommendation-e use kora district-first evidence",
    sourceCount: "sources",
    ragEmpty: "Profile ar weather ready hole RAG evidence dekhabe.",
    crops: "Foshol recommendation",
    cropsEmpty: "Profile ar weather ready hole crop ranking dekhabe.",
    waterNeed: "Panir dorkar",
    risk: "Risk",
    netProfit: "Net profit",
    roi: "ROI",
    suitability: "Suitability",
    seasonPlan: "Moushum execution plan",
    seasonHint: "Kajer type ba mash diye calendar filter korun.",
    yield: "Expected yield",
    revenue: "Revenue",
    totalCost: "Total cost",
    breakEven: "Break-even",
    price: "Price / kg",
    budgetGap: "Budget balance",
    trigger: "Trigger",
    scheduler: "Shar ar sech detail",
    schedulerHint: "FRG dose, sech checkpoint, alternative ar weather warning",
    detailedEvents: "scheduled events",
    financials: "Arthik projection",
    financialHint: "Ek hisab theke revenue, cost, profit, ROI ar break-even.",
    mathConsistent: "Math consistent",
    checkMath: "Math check korun",
    formula: "Calculation",
    costBreakdown: "Detailed khoroch",
    costItems: "cost items",
    needRanking: "Age crop ranking run kore season plan banan.",
    needPlan: "Cost ar return hisab er age season plan banan.",
  },
};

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
  language,
  onSelectStage,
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
  language: Language;
  onSelectStage: (stage: ViewStage) => void;
}) {
  if (activeStage === "intake") return <ProfilePanel profile={profile} missingFields={missingFields} language={language} />;
  if (activeStage === "context") return <ContextPanel context={context ?? result?.context ?? null} />;
  if (activeStage === "trace") return <EmptyStage title="Agent Trace" text="The trace inspector is open on the right side of this workspace." />;

  let panel;
  if (activeStage === "crop_ranking") {
    panel = <CropRankings rankings={result?.cropRankings ?? []} language={language} />;
  } else if (activeStage === "season_plan" || activeStage === "scheduler") {
    panel = activePlan
      ? <div className="space-y-4"><SeasonPlanPanel plan={activePlan} language={language} /><FertigationPanel plan={activePlan} language={language} /></div>
      : <EmptyStage title={reportCopy[language].seasonPlan} text={reportCopy[language].needRanking} />;
  } else if (activeStage === "financials") {
    panel = activePlan
      ? <FinancialPanel plan={activePlan} language={language} />
      : <EmptyStage title={reportCopy[language].financials} text={reportCopy[language].needPlan} />;
  } else if (activeStage === "scenario") {
    panel = <ScenarioPanel result={scenarioResult} baselineReady={Boolean(activePlan)} loading={loading} onSimulate={onSimulateScenario} />;
  } else {
    panel = (
      <div className="space-y-4">
        <ProfilePanel profile={profile} missingFields={missingFields} language={language} showMap={false} />
        <WeatherPanel result={result} language={language} />
        <EvidencePanel result={result} language={language} />
      </div>
    );
  }

  return (
    <>
      <ReportTabs activeStage={activeStage} language={language} result={result} onSelect={onSelectStage} />
      <div id="agrisense-report-panel" role="tabpanel" className="min-w-0">{panel}</div>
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

function ProfilePanel({
  profile,
  missingFields,
  language,
  showMap = true,
}: {
  profile?: IntakeProfile;
  missingFields: string[];
  language: Language;
  showMap?: boolean;
}) {
  const copy = reportCopy[language];
  const fields = [
    [copy.location, profile?.locationText],
    [copy.farmSize, profile?.sizeAcres ? `${profile.sizeAcres} acres` : undefined],
    [copy.soil, profile?.soilType],
    [copy.water, profile?.waterAvailability],
    [copy.budget, profile?.budgetBdt ? formatMoney(profile.budgetBdt) : undefined],
    [copy.season, profile?.targetSeason],
  ];

  return (
    <section className="rounded-lg border border-gray-200 bg-white p-4 dark:border-gray-800 dark:bg-white/[0.03]">
      <div className="flex items-center justify-between gap-3">
        <div>
          <h2 className="text-sm font-bold text-gray-900 dark:text-white">{copy.farmProfile}</h2>
          <p className="mt-1 text-xs text-gray-500 dark:text-gray-400">
            {copy.intakeHint}
          </p>
        </div>
        <span
          className={`rounded-full px-2.5 py-1 text-xs font-medium ${
            missingFields.length === 0
              ? "bg-success-50 text-success-600"
              : "bg-warning-50 text-warning-600"
          }`}
        >
          {missingFields.length === 0 ? copy.complete : `${missingFields.length} ${copy.missing}`}
        </span>
      </div>
      <div className="mt-4 grid grid-cols-2 gap-3 lg:grid-cols-3">
        {fields.map(([label, value]) => (
          <div key={label} className="rounded-lg border border-gray-200 px-3 py-2 dark:border-gray-800">
            <p className="text-xs text-gray-500 dark:text-gray-400">{label}</p>
            <p className="mt-1 truncate text-sm font-medium text-gray-900 dark:text-white">
              {value ?? copy.missingValue}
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
              {localizedMissingField(field, language)}
            </span>
          ))}
        </div>
      )}
      {showMap && profile && (profile.latitude !== undefined || profile.longitude !== undefined) && (
        <div className="mt-4">
          <FarmWeatherMap title={copy.location} profile={profile} language={language} />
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

function WeatherPanel({ result, language }: { result: AgriSenseMessageResult | null; language: Language }) {
  const weather = result?.weather;
  const copy = reportCopy[language];
  if (!weather) {
    return (
      <section className="rounded-lg border border-gray-200 bg-white p-4 dark:border-gray-800 dark:bg-white/[0.03]">
        <h2 className="text-base font-bold text-gray-900 dark:text-white">{copy.weather}</h2>
        <p className="mt-2 text-sm text-gray-500 dark:text-gray-400">{copy.weatherEmpty}</p>
      </section>
    );
  }

  const first = weather.daily[0];
  const rain7d = weather.daily.slice(0, 7).reduce((sum, day) => sum + day.rainfallMm, 0);
  return (
    <section className="rounded-lg border border-gray-200 bg-white p-4 dark:border-gray-800 dark:bg-white/[0.03]">
      <div className="flex flex-col gap-2 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <div className="flex items-center gap-2">
            <SearchIcon width={18} height={18} aria-hidden="true" />
            <h2 className="text-base font-bold text-gray-900 dark:text-white">{copy.liveWeather}</h2>
          </div>
          <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">{weather.locationText}</p>
        </div>
        <span className="w-fit whitespace-nowrap rounded-md bg-brand-50 px-2.5 py-1 text-xs font-bold text-brand-600 dark:bg-brand-500/10 dark:text-brand-300">
          {weather.provider}
        </span>
      </div>

      <div className="mt-4 grid min-w-0 gap-4 lg:grid-cols-[minmax(0,3fr)_minmax(320px,2fr)]">
        <div className="grid min-w-0 grid-cols-2 gap-3 content-start">
          <WeatherMetric label={language === "bn" ? "৭ দিনের বৃষ্টি" : language === "banglish" ? "7 diner brishti" : "7-day rainfall"} value={`${rain7d.toFixed(1)} mm`} tone={rain7d < 10 ? "warning" : "info"} featured />
          <WeatherMetric label={copy.et0} value={first?.referenceEvapotranspirationMm != null ? `${first.referenceEvapotranspirationMm} mm` : "—"} tone="success" featured />
          <WeatherMetric label={copy.tempToday} value={`${first?.temperatureMinC ?? 0}–${first?.temperatureMaxC ?? 0}°C`} />
          <WeatherMetric label={copy.humidity} value={first?.humidityPct != null ? `${first.humidityPct}%` : "—"} />
          <WeatherMetric label={copy.rainToday} value={`${first?.rainfallMm ?? 0} mm`} />
          <WeatherMetric label={copy.soilMoisture} value={first?.soilMoisture0To9cm != null ? String(first.soilMoisture0To9cm) : "—"} />
        </div>
        <FarmWeatherMap
          title={copy.weatherMap}
          profile={result?.farmProfile}
          weather={weather}
          cropLabel={result?.seasonPlan?.crop ?? result?.farmProfile.currentCrop}
          language={language}
          showSummary={false}
          className="min-w-0 p-3"
        />
      </div>
    </section>
  );
}

function WeatherMetric({
  label,
  value,
  tone = "neutral",
  featured = false,
}: {
  label: string;
  value: string;
  tone?: "neutral" | "info" | "success" | "warning";
  featured?: boolean;
}) {
  const toneClass = tone === "success"
    ? "bg-success-50 text-success-600 dark:bg-success-500/10 dark:text-success-400"
    : tone === "warning"
      ? "bg-warning-50 text-warning-700 dark:bg-warning-500/10 dark:text-warning-400"
      : tone === "info"
        ? "bg-brand-50 text-brand-600 dark:bg-brand-500/10 dark:text-brand-300"
        : "bg-gray-50 text-gray-900 dark:bg-white/[0.04] dark:text-white";

  return (
    <div className={`min-w-0 rounded-lg border border-gray-200 p-3 dark:border-gray-800 ${toneClass}`}>
      <p className="text-xs font-medium opacity-75">{label}</p>
      <p className={`mt-1 truncate font-bold tabular-nums ${featured ? "text-xl sm:text-2xl" : "text-base"}`}>{value}</p>
    </div>
  );
}

function EvidencePanel({ result, language }: { result: AgriSenseMessageResult | null; language: Language }) {
  const evidence = result?.retrievedEvidence ?? result?.seasonPlan?.retrievedEvidence ?? [];
  const copy = reportCopy[language];

  return (
    <ReportAccordion
      title={copy.ragProof}
      summary={`${evidence.length} ${copy.sourceCount}`}
      description={copy.ragHint}
    >
      {evidence.length === 0 ? (
        <p className="text-sm text-gray-500 dark:text-gray-400">{copy.ragEmpty}</p>
      ) : (
        <div className="divide-y divide-gray-200 dark:divide-gray-800">
          {evidence.slice(0, 6).map((item) => (
            <article key={item.id} className="grid gap-2 py-3 first:pt-0 last:pb-0 md:grid-cols-[minmax(0,1fr)_minmax(0,2fr)]">
              <div className="min-w-0">
                <p className="break-words text-sm font-bold text-gray-900 dark:text-white">{item.title}</p>
                <div className="mt-1 flex flex-wrap items-center gap-2 text-xs text-gray-500 dark:text-gray-400">
                  <span className="whitespace-nowrap rounded-md bg-gray-100 px-2 py-1 font-semibold dark:bg-white/[0.06]">{item.source}</span>
                  <span className="truncate">{item.citation ?? item.id}</span>
                </div>
              </div>
              <p className="text-sm leading-6 text-gray-600 dark:text-gray-300">{item.content}</p>
            </article>
          ))}
        </div>
      )}
    </ReportAccordion>
  );
}

function CropRankings({ rankings, language }: { rankings: CropRecommendation[]; language: Language }) {
  const copy = reportCopy[language];
  return (
    <section className="rounded-lg border border-gray-200 bg-white p-4 dark:border-gray-800 dark:bg-white/[0.03]">
      <div className="flex items-center gap-2">
        <BoxIcon width={18} height={18} aria-hidden="true" />
        <h2 className="text-base font-bold text-gray-900 dark:text-white">{copy.crops}</h2>
      </div>
      {rankings.length === 0 ? (
        <p className="mt-2 text-sm text-gray-500 dark:text-gray-400">{copy.cropsEmpty}</p>
      ) : (
        <div className="mt-4 grid gap-3 md:grid-cols-2">
          {rankings.map((crop, index) => (
            <CropRow key={crop.crop} crop={crop} index={index} language={language} featured={index === 0} />
          ))}
        </div>
      )}
    </section>
  );
}

function CropRow({
  crop,
  index,
  language,
  featured,
}: {
  crop: CropRecommendation;
  index: number;
  language: Language;
  featured: boolean;
}) {
  const copy = reportCopy[language];
  const dotClass = index % 3 === 0 ? "bg-brand-500" : index % 3 === 1 ? "bg-success-500" : "bg-warning-500";
  return (
    <article className={`rounded-lg border border-gray-200 p-4 dark:border-gray-800 ${featured ? "md:col-span-2 md:grid md:grid-cols-[minmax(0,1.3fr)_minmax(280px,0.7fr)] md:gap-5" : ""}`}>
      <div className="min-w-0">
        <div className="flex items-start justify-between gap-3">
          <div className="flex min-w-0 items-center gap-2">
            <span className={`h-2.5 w-2.5 shrink-0 rounded-sm ${dotClass}`} aria-hidden="true" />
            <h3 className="truncate text-lg font-bold capitalize text-gray-900 dark:text-white">{crop.crop}</h3>
          </div>
          <span className="shrink-0 whitespace-nowrap rounded-md bg-gray-100 px-2.5 py-1 text-xs font-bold text-gray-700 dark:bg-white/[0.06] dark:text-gray-200">
            {copy.suitability} {crop.suitabilityScore}/100
          </span>
        </div>
        <p className="mt-2 text-sm leading-6 text-gray-600 dark:text-gray-300">{crop.reasoning}</p>
        <div className="mt-3 flex flex-wrap gap-x-5 gap-y-1 text-xs text-gray-500 dark:text-gray-400">
          <span>{copy.waterNeed}: <strong className="font-semibold text-gray-800 dark:text-gray-100">{crop.waterNeed}</strong></span>
          <span>{copy.risk}: <strong className="font-semibold text-gray-800 dark:text-gray-100">{crop.riskLevel}</strong></span>
        </div>
      </div>
      <div className={`mt-4 grid grid-cols-2 gap-2 ${featured ? "md:mt-0" : ""}`}>
        <div className="rounded-lg bg-success-50 p-3 text-success-700 dark:bg-success-500/10 dark:text-success-400">
          <p className="text-xs font-semibold opacity-80">{copy.netProfit}</p>
          <p className="mt-1 truncate text-xl font-bold tabular-nums sm:text-2xl">{formatMoney(crop.netProfitBdt)}</p>
        </div>
        <div className="rounded-lg bg-brand-50 p-3 text-brand-700 dark:bg-brand-500/10 dark:text-brand-300">
          <p className="text-xs font-semibold opacity-80">{copy.roi}</p>
          <p className="mt-1 text-xl font-bold tabular-nums sm:text-2xl">{crop.roiPct}%</p>
        </div>
      </div>
    </article>
  );
}

function SeasonPlanPanel({
  plan,
  language,
}: {
  plan: NonNullable<AgriSenseMessageResult["seasonPlan"]>;
  language: Language;
}) {
  const copy = reportCopy[language];
  return (
    <section className="rounded-lg border border-gray-200 bg-white p-4 dark:border-gray-800 dark:bg-white/[0.03]">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div className="min-w-0">
          <div className="flex items-center gap-2">
            <CalendarIcon width={18} height={18} aria-hidden="true" />
            <h2 className="text-base font-bold text-gray-900 dark:text-white">{copy.seasonPlan}</h2>
          </div>
          <p className="mt-1 max-w-3xl text-sm leading-6 text-gray-500 dark:text-gray-400">{copy.seasonHint}</p>
        </div>
        <span className="w-fit shrink-0 whitespace-nowrap rounded-md bg-brand-50 px-2.5 py-1 text-xs font-bold text-brand-600 dark:bg-brand-500/10 dark:text-brand-300">
          {plan.crop}
        </span>
      </div>

      <div className="mt-4 grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Metric label={copy.yield} value={`${plan.financials.expectedYieldKg} kg`} />
        <Metric label={copy.netProfit} value={formatMoney(plan.financials.netProfitBdt)} />
        <Metric label={copy.roi} value={`${plan.financials.roiPct}%`} />
        <Metric label={copy.budgetGap} value={formatMoney(plan.financials.budgetSurplusBdt)} />
      </div>

      <div className="mt-5">
        <SeasonTimeline tasks={plan.tasks} crop={plan.crop} language={language} />
      </div>
    </section>
  );
}

function FertigationPanel({
  plan,
  language,
}: {
  plan: NonNullable<AgriSenseMessageResult["seasonPlan"]>;
  language: Language;
}) {
  const tasks = plan.tasks.filter((task) => task.phase === "fertilizer" || task.phase === "irrigation");
  const summary = plan.schedulerSummary;
  const totals = summary?.fertilizerTotals ?? {};
  const copy = reportCopy[language];

  return (
    <ReportAccordion
      title={copy.scheduler}
      summary={`${tasks.length} ${copy.detailedEvents}`}
      description={copy.schedulerHint}
    >
      <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
        <Metric label={language === "bn" ? "সারের খরচ" : "Fertilizer cost"} value={formatMoney(summary?.totalFertilizerCostBdt ?? sumTaskCosts(tasks, "fertilizer"))} />
        <Metric label={language === "bn" ? "সেচের খরচ" : "Irrigation cost"} value={formatMoney(summary?.totalIrrigationCostBdt ?? sumTaskCosts(tasks, "irrigation"))} />
        <Metric label={language === "bn" ? "সেচের সংখ্যা" : "Irrigation events"} value={summary?.irrigationEvents ?? tasks.filter((task) => task.phase === "irrigation").length} />
        <Metric label={language === "bn" ? "বৃষ্টি সতর্কতা" : "Rain warnings"} value={summary?.rainDelayWarnings ?? tasks.filter((task) => task.delayRecommended).length} />
        <Metric label={language === "bn" ? "উরিয়া" : "Urea"} value={formatInputTotal(totals, "Urea")} />
        <Metric label="TSP" value={formatInputTotal(totals, "TSP")} />
        <Metric label="MoP" value={formatInputTotal(totals, "MoP")} />
        <Metric label={language === "bn" ? "উর্বরতা" : "Fertility"} value={summary?.fertilityClass ?? "medium"} />
      </div>

      {tasks.length === 0 ? (
        <p className="mt-4 text-sm text-gray-500 dark:text-gray-400">
          {language === "bn" ? "এই পরিকল্পনায় সার বা সেচের কাজ নেই।" : "No fertilizer or irrigation tasks are available."}
        </p>
      ) : (
        <div className="mt-4 divide-y divide-gray-200 border-y border-gray-200 dark:divide-gray-800 dark:border-gray-800">
          {tasks.map((task) => (
            <article key={`${task.phase}-${task.startDate}-${task.title}`} className="grid gap-2 py-3 md:grid-cols-[120px_minmax(0,1fr)_110px]">
              <div className="text-xs font-semibold tabular-nums text-gray-500 dark:text-gray-400">
                {formatDate(task.startDate)} – {formatDate(task.endDate)}
              </div>
              <div className="min-w-0">
                <p className="text-sm font-bold text-gray-900 dark:text-white">{task.title}</p>
                <p className="mt-1 text-sm leading-6 text-gray-600 dark:text-gray-300">{task.description}</p>
                {(task.inputs ?? []).length > 0 && (
                  <p className="mt-2 text-xs text-gray-500 dark:text-gray-400">
                    {(task.inputs ?? []).map((input) => `${input.item} ${input.quantity} ${input.unit}`).join(" · ")}
                  </p>
                )}
              </div>
              <div className="text-right text-sm font-bold tabular-nums text-gray-900 dark:text-white">
                {task.totalCostBdt ? formatMoney(task.totalCostBdt) : "—"}
              </div>
            </article>
          ))}
        </div>
      )}

      {summary?.sources.length ? <p className="mt-3 text-xs text-gray-500 dark:text-gray-400">{summary.sources.join(" · ")}</p> : null}
    </ReportAccordion>
  );
}

function FinancialPanel({
  plan,
  language,
}: {
  plan: NonNullable<AgriSenseMessageResult["seasonPlan"]>;
  language: Language;
}) {
  const financials = plan.financials;
  const copy = reportCopy[language];
  const invariantOk = Math.round(financials.expectedRevenueBdt - financials.totalCostBdt) === Math.round(financials.netProfitBdt);

  return (
    <section className="rounded-lg border border-gray-200 bg-white p-4 dark:border-gray-800 dark:bg-white/[0.03]">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <h2 className="text-base font-bold text-gray-900 dark:text-white">{copy.financials}</h2>
          <p className="mt-1 max-w-3xl text-sm leading-6 text-gray-500 dark:text-gray-400">{copy.financialHint}</p>
        </div>
        <span className={`w-fit whitespace-nowrap rounded-md px-2.5 py-1 text-xs font-bold ${invariantOk ? "bg-success-50 text-success-600 dark:bg-success-500/10 dark:text-success-400" : "bg-error-50 text-error-600 dark:bg-error-500/10 dark:text-error-500"}`}>
          {invariantOk ? copy.mathConsistent : copy.checkMath}
        </span>
      </div>

      <div className="mt-4 grid grid-cols-2 gap-3 lg:grid-cols-4">
        <div className="col-span-2 rounded-lg bg-success-50 p-4 text-success-700 dark:bg-success-500/10 dark:text-success-400 lg:col-span-1">
          <p className="text-xs font-semibold opacity-80">{copy.netProfit}</p>
          <p className="mt-1 text-2xl font-bold tabular-nums">{formatMoney(financials.netProfitBdt)}</p>
        </div>
        <div className="rounded-lg bg-brand-50 p-4 text-brand-700 dark:bg-brand-500/10 dark:text-brand-300">
          <p className="text-xs font-semibold opacity-80">{copy.roi}</p>
          <p className="mt-1 text-2xl font-bold tabular-nums">{financials.roiPct}%</p>
        </div>
        <Metric label={copy.revenue} value={formatMoney(financials.expectedRevenueBdt)} />
        <Metric label={copy.totalCost} value={formatMoney(financials.totalCostBdt)} />
        <Metric label={copy.yield} value={`${financials.expectedYieldKg} kg`} />
        <Metric label={copy.price} value={formatMoney(financials.pricePerKgBdt)} />
        <Metric label={copy.breakEven} value={`${financials.breakEvenYieldKg} kg`} />
        <Metric label={copy.budgetGap} value={formatMoney(financials.budgetSurplusBdt)} />
      </div>

      <div className="mt-4 rounded-lg bg-gray-50 px-3 py-2 text-sm text-gray-600 dark:bg-white/[0.04] dark:text-gray-300">
        <strong className="font-bold text-gray-900 dark:text-white">{copy.formula}:</strong>{" "}
        {formatMoney(financials.expectedRevenueBdt)} − {formatMoney(financials.totalCostBdt)} = {formatMoney(financials.netProfitBdt)}
      </div>

      <div className="mt-4">
        <ReportAccordion title={copy.costBreakdown} summary={`${financials.costBreakdown.length} ${copy.costItems}`}>
          <div className="divide-y divide-gray-200 dark:divide-gray-800">
            {financials.costBreakdown.map((item) => (
              <div key={item.category} className="grid gap-1 py-3 first:pt-0 last:pb-0 sm:grid-cols-[minmax(0,1fr)_140px] sm:gap-3">
                <div>
                  <p className="text-sm font-bold text-gray-900 dark:text-white">{item.label}</p>
                  <p className="mt-1 text-sm leading-6 text-gray-500 dark:text-gray-400">{item.reasoning}</p>
                </div>
                <p className="text-left text-sm font-bold tabular-nums text-gray-900 dark:text-white sm:text-right">{formatMoney(item.amountBdt)}</p>
              </div>
            ))}
          </div>
        </ReportAccordion>
      </div>
    </section>
  );
}


function localizedMissingField(field: string, language: Language): string {
  if (language === "en") return field;
  const labels: Record<string, Record<Exclude<Language, "en">, string>> = {
    Location: { bn: "অবস্থান", banglish: "Location" },
    "Farm size": { bn: "জমির আকার", banglish: "Jomir size" },
    Soil: { bn: "মাটি", banglish: "Mati" },
    Water: { bn: "পানি", banglish: "Pani" },
    Budget: { bn: "বাজেট", banglish: "Budget" },
    Season: { bn: "মৌসুম", banglish: "Moushum" },
  };
  return labels[field]?.[language] ?? field;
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
