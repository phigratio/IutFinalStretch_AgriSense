import type {
  AgriSenseMessageResult,
  AgriSenseWorkspace,
  IntakeProfile,
  MemoryOutcome,
  MemorySessionSummary,
  WorkspaceFarmCard,
  WorkspaceSuggestedAction,
} from "../../api/agrisense.js";
import { stageLabels, workflowStages } from "./config.js";
import Metric from "./Metric.js";
import type { FocusedStageMeta, ViewStage } from "./types.js";
import { actionsForFarm, formatDate, profileSummary, shortId } from "./utils.js";

const successPillClass = "rounded-full bg-success-50 px-2.5 py-1 text-[11px] font-semibold text-success-700 dark:bg-success-500/15 dark:text-success-400";
const warningPillClass = "rounded-full bg-warning-50 px-2.5 py-1 text-[11px] font-semibold text-warning-700 dark:bg-warning-500/15 dark:text-warning-400";

export function RubricCoverageStrip() {
  const items = [
    "Conversational intake",
    "Live weather",
    "Crop ranking",
    "Season plan",
    "Financial projection",
    "RAG evidence",
    "Visible trace",
    "Persistent memory",
    "Proactive advice",
    "Pest risk",
    "Marketplace",
    "BDApps payment",
  ];

  return (
    <section className="mb-4 rounded-lg border border-gray-200 bg-white p-4 dark:border-gray-800 dark:bg-white/[0.03]">
      <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        <div>
          <h2 className="text-sm font-semibold text-gray-900 dark:text-white">Hackathon Criteria Coverage</h2>
          <p className="mt-1 text-xs text-gray-500 dark:text-gray-400">
            Each sidebar page maps to a rubric item and keeps backend evidence visible.
          </p>
        </div>
        <span className="rounded-full bg-success-50 px-2.5 py-1 text-xs font-semibold text-success-700 dark:bg-success-500/15 dark:text-success-400">
          Tier 0 + Tier 1 + selected Tier 2
        </span>
      </div>
      <div className="mt-4 grid gap-2 sm:grid-cols-2 lg:grid-cols-4">
        {items.map((item) => (
          <div key={item} className="rounded-lg border border-gray-200 bg-gray-50 px-3 py-2 text-xs font-semibold text-gray-700 dark:border-gray-800 dark:bg-white/[0.04] dark:text-gray-200">
            {item}
          </div>
        ))}
      </div>
    </section>
  );
}

export function FocusedStageHero({
  activeStage,
  meta,
  profile,
  result,
  traceCount,
  onRun,
  loading,
}: {
  activeStage: ViewStage;
  meta: FocusedStageMeta;
  profile?: IntakeProfile;
  result: AgriSenseMessageResult | null;
  traceCount: number;
  onRun: () => void;
  loading: boolean;
}) {
  const readiness = stageReadiness(activeStage, result);
  return (
    <section className="mb-4 rounded-lg border border-gray-200 bg-white p-5 dark:border-gray-800 dark:bg-white/[0.03]">
      <div className="grid gap-4 xl:grid-cols-[minmax(0,1.2fr)_minmax(320px,0.8fr)]">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <span className="rounded-full bg-brand-50 px-2.5 py-1 text-xs font-semibold text-brand-600 dark:bg-brand-500/15 dark:text-brand-300">
              {meta.rubric}
            </span>
            <span className={`rounded-full px-2.5 py-1 text-xs font-semibold ${readiness.ready ? successPillClass : warningPillClass}`}>
              {readiness.label}
            </span>
          </div>
          <h2 className="mt-3 text-xl font-semibold text-gray-900 dark:text-white">{meta.title}</h2>
          <p className="mt-2 max-w-4xl text-sm leading-6 text-gray-600 dark:text-gray-300">{meta.evidence}</p>
          <div className="mt-4 grid gap-2 sm:grid-cols-2 lg:grid-cols-4">
            <Metric label="Farm" value={profile ? profileSummary(profile) : "No profile selected"} />
            <Metric label="Session" value={result?.sessionId ? shortId(result.sessionId) : "new"} />
            <Metric label="Trace events" value={traceCount} />
            <Metric label="Stage" value={stageLabels[activeStage]} />
          </div>
        </div>
        <div className="rounded-lg border border-gray-200 bg-gray-50 p-4 dark:border-gray-800 dark:bg-white/[0.04]">
          <p className="text-xs font-semibold text-gray-900 dark:text-white">Backend connection</p>
          <p className="mt-2 text-xs leading-5 text-gray-500 dark:text-gray-400">{meta.subtitle}</p>
          <button
            type="button"
            onClick={onRun}
            disabled={loading || activeStage === "trace" || activeStage === "context" || activeStage === "scheduler"}
            className="mt-4 h-10 w-full rounded-lg bg-brand-500 px-4 text-sm font-medium text-white hover:bg-brand-600 disabled:cursor-not-allowed disabled:opacity-50"
          >
            {loading ? "Running..." : meta.runLabel}
          </button>
        </div>
      </div>
    </section>
  );
}

export function FocusedStageControlPanel({
  activeStage,
  meta,
  profile,
  workspace,
  selectedFarmId,
  useMemory,
  outcomes,
  onToggleMemory,
  onUseMemory,
  onRun,
  loading,
}: {
  activeStage: ViewStage;
  meta: FocusedStageMeta;
  profile?: IntakeProfile;
  workspace: AgriSenseWorkspace | null;
  selectedFarmId?: string;
  useMemory: boolean;
  outcomes: MemoryOutcome[];
  onToggleMemory: (enabled: boolean) => void;
  onUseMemory: (outcome: MemoryOutcome) => void;
  onRun: () => void;
  loading: boolean;
}) {
  const selectedFarm = workspace?.farmCards.find((card) => card.farmId === selectedFarmId) ?? workspace?.farmCards[0];
  const visibleOutcomes = outcomes.slice(0, 3);

  return (
    <section className="rounded-lg border border-gray-200 bg-white p-4 dark:border-gray-800 dark:bg-white/[0.03]">
      <div className="flex items-center justify-between gap-3">
        <div>
          <h2 className="text-sm font-semibold text-gray-900 dark:text-white">Module Controls</h2>
          <p className="mt-1 text-xs text-gray-500 dark:text-gray-400">{meta.rubric}</p>
        </div>
        <span className="rounded-full bg-brand-50 px-2.5 py-1 text-xs font-semibold text-brand-500">
          {stageLabels[activeStage]}
        </span>
      </div>
      <button
        type="button"
        onClick={onRun}
        disabled={loading || activeStage === "trace" || activeStage === "context" || activeStage === "scheduler" || activeStage === "scenario"}
        className="mt-4 h-10 w-full rounded-lg bg-gray-900 px-4 text-sm font-medium text-white hover:bg-gray-800 disabled:cursor-not-allowed disabled:opacity-50 dark:bg-white dark:text-gray-900"
      >
        {loading ? "Running..." : meta.runLabel}
      </button>

      <div className="mt-4 rounded-lg border border-gray-200 p-3 dark:border-gray-800">
        <p className="text-xs font-semibold text-gray-900 dark:text-white">Farm Context</p>
        <div className="mt-3 grid grid-cols-2 gap-2">
          <Metric label="Location" value={profile?.locationText ?? selectedFarm?.profile.locationText ?? "n/a"} />
          <Metric label="Size" value={profile?.sizeAcres ? `${profile.sizeAcres} acres` : selectedFarm?.profile.sizeAcres ? `${selectedFarm.profile.sizeAcres} acres` : "n/a"} />
          <Metric label="Soil" value={profile?.soilType ?? selectedFarm?.profile.soilType ?? "n/a"} />
          <Metric label="Season" value={profile?.targetSeason ?? selectedFarm?.profile.targetSeason ?? "n/a"} />
        </div>
      </div>

      <label className="mt-4 flex cursor-pointer items-center gap-2 text-xs font-medium text-gray-700 dark:text-gray-200">
        <input
          type="checkbox"
          checked={useMemory}
          onChange={(event) => onToggleMemory(event.target.checked)}
          className="h-4 w-4 rounded border-gray-300 text-brand-500 focus:ring-brand-500"
        />
        Use previous sessions
      </label>

      <div className="mt-4 space-y-2">
        <p className="text-xs font-semibold text-gray-900 dark:text-white">Remembered Outcomes</p>
        {visibleOutcomes.length === 0 ? (
          <p className="text-xs text-gray-500 dark:text-gray-400">No matching memory outcomes loaded.</p>
        ) : (
          visibleOutcomes.map((outcome) => (
            <button
              key={outcome.id}
              type="button"
              onClick={() => onUseMemory(outcome)}
              className="w-full rounded-lg border border-gray-200 px-3 py-2 text-left text-xs hover:bg-gray-50 dark:border-gray-800 dark:hover:bg-white/[0.04]"
            >
              <span className="block font-semibold text-gray-900 dark:text-white">{outcome.title}</span>
              <span className="mt-1 line-clamp-2 block leading-5 text-gray-500 dark:text-gray-400">{outcome.summary}</span>
            </button>
          ))
        )}
      </div>
    </section>
  );
}

function stageReadiness(stage: ViewStage, result: AgriSenseMessageResult | null): { ready: boolean; label: string } {
  if (stage === "full") return { ready: Boolean(result?.seasonPlan), label: result?.seasonPlan ? "Complete run ready" : "Run needed" };
  if (stage === "intake") return { ready: Boolean(result?.farmProfile && result.missingFields.length === 0), label: result?.farmProfile ? "Profile loaded" : "Needs intake" };
  if (stage === "weather") return { ready: Boolean(result?.weather), label: result?.weather ? "Weather loaded" : "Needs weather" };
  if (stage === "evidence" || stage === "context") return { ready: Boolean(result?.retrievedEvidence?.length || result?.context), label: "Evidence check" };
  if (stage === "crop_ranking") return { ready: Boolean(result?.cropRankings?.length), label: result?.cropRankings?.length ? `${result.cropRankings.length} crops` : "Needs ranking" };
  if (stage === "season_plan" || stage === "scheduler" || stage === "financials" || stage === "scenario") return { ready: Boolean(result?.seasonPlan), label: result?.seasonPlan ? "Plan loaded" : "Needs plan" };
  return { ready: true, label: "Trace view" };
}

export function WorkflowStageSidebar({
  activeStage,
  result,
  loading,
  onSelect,
  onRun,
}: {
  activeStage: ViewStage;
  result: AgriSenseMessageResult | null;
  loading: boolean;
  onSelect: (stage: ViewStage) => void;
  onRun: (stage: ViewStage) => void;
}) {
  const available = new Set<ViewStage>(["intake", "trace", "full"]);
  if (result?.farmProfile) available.add("weather");
  if (result?.context) available.add("context");
  if (result?.weather) available.add("evidence");
  if (result?.retrievedEvidence?.length) available.add("crop_ranking");
  if (result?.cropRankings?.length) {
    available.add("season_plan");
    available.add("financials");
  }

  if (result?.seasonPlan) {
    available.add("season_plan");
    available.add("scheduler");
    available.add("financials");
    available.add("scenario");
  }

  return (
    <section className="rounded-lg border border-gray-200 bg-white p-3 dark:border-gray-800 dark:bg-white/[0.03]">
      <div className="mb-3 flex items-center justify-between gap-3">
        <div>
          <h2 className="text-sm font-semibold text-gray-900 dark:text-white">Agent Workflow</h2>
          <p className="mt-1 text-xs text-gray-500 dark:text-gray-400">Jump to any module and continue from there.</p>
        </div>
        <span className="rounded-full bg-brand-50 px-2.5 py-1 text-xs font-semibold text-brand-500">
          {stageLabels[activeStage]}
        </span>
      </div>
      <div className="grid gap-2 md:grid-cols-2">
        {workflowStages.map((stage) => {
          const canRun = stage.id !== "trace" && (available.has(stage.id) || Boolean(result?.farmProfile && result.missingFields.length === 0));
          const active = activeStage === stage.id;
          return (
            <div
              key={stage.id}
              className={`rounded-lg border p-3 ${
                active
                  ? "border-brand-300 bg-brand-50/70 dark:border-brand-500/40 dark:bg-brand-500/[0.08]"
                  : "border-gray-200 bg-gray-50 dark:border-gray-800 dark:bg-white/[0.03]"
              }`}
            >
              <button
                type="button"
                onClick={() => onSelect(stage.id)}
                className="block w-full text-left"
              >
                <div className="flex items-center justify-between gap-2">
                  <p className="text-xs font-semibold text-gray-900 dark:text-white">{stage.label}</p>
                  <span className="text-[11px] text-gray-500 dark:text-gray-400">{stage.tool}</span>
                </div>
                <p className="mt-1 text-xs leading-5 text-gray-500 dark:text-gray-400">{stage.description}</p>
              </button>
              <button
                type="button"
                onClick={() => onRun(stage.id)}
                disabled={loading || !canRun}
                className="mt-3 w-full rounded-lg border border-gray-200 bg-white px-3 py-2 text-xs font-medium text-gray-700 hover:bg-gray-50 disabled:cursor-not-allowed disabled:opacity-50 dark:border-gray-800 dark:bg-white/[0.04] dark:text-gray-200"
              >
                Run / Continue
              </button>
            </div>
          );
        })}
      </div>
    </section>
  );
}

export function WorkspaceResumePanel({
  activeStage,
  workspace,
  selectedFarmId,
  onSelectFarm,
  onRunAction,
}: {
  activeStage: ViewStage;
  workspace: AgriSenseWorkspace | null;
  selectedFarmId?: string;
  onSelectFarm: (card: WorkspaceFarmCard) => void;
  onRunAction: (action: WorkspaceSuggestedAction) => void;
}) {
  const selectedFarm = workspace?.farmCards.find((card) => card.farmId === selectedFarmId) ?? workspace?.farmCards[0];
  const selectedWeather = selectedFarm ? workspace?.weatherCards.find((card) => card.farmId === selectedFarm.farmId) : undefined;
  const selectedEvidence = selectedFarm
    ? workspace?.evidenceCards.find((card) => card.farmId === selectedFarm.farmId || card.sessionId === selectedFarm.sessionId)
    : undefined;
  const actions = selectedFarm ? actionsForFarm(selectedFarm, Boolean(selectedWeather), Boolean(selectedEvidence)) : [];
  const focusedActions = activeStage === "weather"
    ? actions.filter((action) => action.workflowStage === "weather" || action.workflowStage === "intake")
    : activeStage === "evidence"
      ? actions.filter((action) => action.workflowStage === "evidence" || action.workflowStage === "weather" || action.workflowStage === "intake")
      : actions;

  return (
    <section className="mb-4 rounded-lg border border-gray-200 bg-white p-4 dark:border-gray-800 dark:bg-white/[0.03]">
      <div className="flex flex-col gap-3 lg:flex-row lg:items-start lg:justify-between">
        <div>
          <h2 className="text-sm font-semibold text-gray-900 dark:text-white">Resume From Saved Farm Data</h2>
          <p className="mt-1 text-xs text-gray-500 dark:text-gray-400">
            Pick a previous farm/session, then run only the current module instead of restarting the full workflow.
          </p>
        </div>
        <span className="rounded-full bg-brand-50 px-2.5 py-1 text-xs font-semibold text-brand-500">
          {workspace ? `${workspace.farmCards.length} farm${workspace.farmCards.length === 1 ? "" : "s"}` : "Loading"}
        </span>
      </div>

      {!workspace || workspace.farmCards.length === 0 ? (
        <p className="mt-3 text-sm text-gray-500 dark:text-gray-400">No saved farm profile found yet. Use the intake chat once, then weather and evidence can resume from here.</p>
      ) : (
        <>
          <div className="mt-4 grid gap-3 xl:grid-cols-3">
            {workspace.farmCards.slice(0, 6).map((card) => (
              <button
                key={card.farmId}
                type="button"
                onClick={() => onSelectFarm(card)}
                className={`rounded-lg border p-3 text-left transition ${
                  card.farmId === selectedFarm?.farmId
                    ? "border-brand-300 bg-brand-50/80 dark:border-brand-500/40 dark:bg-brand-500/[0.08]"
                    : "border-gray-200 bg-gray-50 hover:bg-white dark:border-gray-800 dark:bg-white/[0.03] dark:hover:bg-white/[0.06]"
                }`}
              >
                <div className="flex items-start justify-between gap-2">
                  <p className="truncate text-sm font-semibold text-gray-900 dark:text-white">{profileSummary(card.profile)}</p>
                  <span className={card.completion === "complete" ? successPillClass : warningPillClass}>
                    {card.completion}
                  </span>
                </div>
                <p className="mt-2 text-xs text-gray-500 dark:text-gray-400">
                  {card.missingFields.length === 0 ? "Ready for weather and evidence." : `Missing ${card.missingFields.join(", ")}.`}
                </p>
                <p className="mt-2 text-[11px] text-gray-400">Updated {new Date(card.updatedAt).toLocaleString()} · {card.sessionId ? shortId(card.sessionId) : "no session"}</p>
              </button>
            ))}
          </div>

          <div className="mt-4 grid gap-3 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)_minmax(260px,0.75fr)]">
            <ResumeInfoCard
              title="Latest Weather"
              value={selectedWeather ? `${selectedWeather.rain7dMm} mm rain / 7d` : "Not fetched yet"}
              detail={selectedWeather ? `${selectedWeather.weather.locationText} · ${new Date(selectedWeather.refreshedAt).toLocaleString()}` : "Run weather for the selected farm."}
            />
            <ResumeInfoCard
              title="Latest Evidence"
              value={selectedEvidence ? `${selectedEvidence.count} source item(s)` : "Not retrieved yet"}
              detail={selectedEvidence ? `Last retrieval ${new Date(selectedEvidence.retrievedAt).toLocaleString()}` : "Run evidence after profile and weather are ready."}
            />
            <div className="rounded-lg border border-gray-200 p-3 dark:border-gray-800">
              <p className="text-xs font-semibold text-gray-900 dark:text-white">Suggested Action</p>
              <div className="mt-3 space-y-2">
                {focusedActions.slice(0, 3).map((action) => (
                  <button
                    key={action.id}
                    type="button"
                    onClick={() => onRunAction(action)}
                    className="w-full rounded-lg bg-brand-500 px-3 py-2 text-left text-xs font-semibold text-white hover:bg-brand-600"
                  >
                    {action.label}
                    <span className="mt-1 block font-normal opacity-85">{action.reason}</span>
                  </button>
                ))}
              </div>
            </div>
          </div>
        </>
      )}
    </section>
  );
}

function ResumeInfoCard({ title, value, detail }: { title: string; value: string; detail: string }) {
  return (
    <div className="rounded-lg border border-gray-200 p-3 dark:border-gray-800">
      <p className="text-xs font-semibold text-gray-900 dark:text-white">{title}</p>
      <p className="mt-2 text-sm font-semibold text-gray-800 dark:text-gray-100">{value}</p>
      <p className="mt-1 text-xs leading-5 text-gray-500 dark:text-gray-400">{detail}</p>
    </div>
  );
}

export function MemoryPanel({
  useMemory,
  outcomes,
  sessions,
  onToggle,
  onUse,
  onIgnore,
  onViewTrace,
}: {
  useMemory: boolean;
  outcomes: MemoryOutcome[];
  sessions: MemorySessionSummary[];
  onToggle: (enabled: boolean) => void;
  onUse: (outcome: MemoryOutcome) => void;
  onIgnore: (id: string) => void;
  onViewTrace: () => void;
}) {
  const visibleOutcomes = outcomes.slice(0, 5);

  return (
    <section className="mb-4 rounded-lg border border-gray-200 bg-white p-4 dark:border-gray-800 dark:bg-white/[0.03]">
      <div className="flex flex-col gap-3 lg:flex-row lg:items-start lg:justify-between">
        <div>
          <h2 className="text-sm font-semibold text-gray-900 dark:text-white">Remembered From Previous Sessions</h2>
          <p className="mt-1 text-xs text-gray-500 dark:text-gray-400">
            Ranked farm facts, prior decisions, financial results, risks, and pending tasks.
          </p>
        </div>
        <label className="flex cursor-pointer items-center gap-2 text-xs font-medium text-gray-700 dark:text-gray-200">
          <input
            type="checkbox"
            checked={useMemory}
            onChange={(event) => onToggle(event.target.checked)}
            className="h-4 w-4 rounded border-gray-300 text-brand-500 focus:ring-brand-500"
          />
          Use previous sessions
        </label>
      </div>

      {!useMemory ? (
        <p className="mt-3 text-sm text-gray-500 dark:text-gray-400">Memory recall is off for this session.</p>
      ) : visibleOutcomes.length === 0 ? (
        <p className="mt-3 text-sm text-gray-500 dark:text-gray-400">No previous outcomes found yet.</p>
      ) : (
        <div className="mt-4 grid gap-3 xl:grid-cols-5">
          {visibleOutcomes.map((outcome) => (
            <div key={outcome.id} className="rounded-lg border border-gray-200 p-3 dark:border-gray-800">
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <p className="truncate text-xs font-semibold text-gray-900 dark:text-white">{outcome.title}</p>
                  <p className="mt-1 text-[11px] capitalize text-gray-500 dark:text-gray-400">
                    {outcome.kind.replace("_", " ")} · {Math.round(outcome.score)}
                  </p>
                </div>
              </div>
              <p className="mt-2 line-clamp-3 text-xs leading-5 text-gray-500 dark:text-gray-400">{outcome.summary}</p>
              <div className="mt-3 flex gap-2">
                <button
                  type="button"
                  onClick={() => onUse(outcome)}
                  className="rounded-lg bg-brand-500 px-2.5 py-1.5 text-xs font-medium text-white hover:bg-brand-600"
                >
                  Use
                </button>
                <button
                  type="button"
                  onClick={() => onIgnore(outcome.id)}
                  className="rounded-lg border border-gray-200 px-2.5 py-1.5 text-xs font-medium text-gray-700 hover:bg-gray-50 dark:border-gray-800 dark:text-gray-200 dark:hover:bg-white/[0.06]"
                >
                  Ignore
                </button>
                <button
                  type="button"
                  onClick={onViewTrace}
                  className="rounded-lg border border-gray-200 px-2.5 py-1.5 text-xs font-medium text-gray-700 hover:bg-gray-50 dark:border-gray-800 dark:text-gray-200 dark:hover:bg-white/[0.06]"
                >
                  Source
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {useMemory && sessions.length > 0 && (
        <div className="mt-4 border-t border-gray-200 pt-3 dark:border-gray-800">
          <p className="text-xs font-semibold text-gray-900 dark:text-white">Session History</p>
          <div className="mt-2 grid gap-2 md:grid-cols-2 xl:grid-cols-4">
            {sessions.slice(0, 4).map((session) => (
              <div key={session.id} className="rounded-lg bg-gray-50 px-3 py-2 dark:bg-white/[0.04]">
                <div className="flex items-center justify-between gap-2">
                  <p className="text-xs font-medium text-gray-900 dark:text-white">{shortId(session.id)}</p>
                  <span className="text-[11px] text-gray-500 dark:text-gray-400">{session.status}</span>
                </div>
                <p className="mt-1 truncate text-[11px] text-gray-500 dark:text-gray-400">
                  {session.selectedCrop ?? session.channel} · {formatDate(session.updatedAt.slice(0, 10))}
                </p>
              </div>
            ))}
          </div>
        </div>
      )}
    </section>
  );
}

