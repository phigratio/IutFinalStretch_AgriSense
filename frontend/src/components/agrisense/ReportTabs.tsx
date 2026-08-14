import type { KeyboardEvent } from "react";
import type { AgriSenseMessageResult } from "../../api/agrisense.js";
import type { Language, ViewStage } from "./types.js";

type ReportTabId = "overview" | "crops" | "execution" | "financials";

interface ReportTabsProps {
  activeStage: ViewStage;
  language: Language;
  result: AgriSenseMessageResult | null;
  onSelect: (stage: ViewStage) => void;
}

const tabStages: Record<ReportTabId, ViewStage> = {
  overview: "weather",
  crops: "crop_ranking",
  execution: "season_plan",
  financials: "financials",
};

const labels: Record<Language, Record<ReportTabId, string>> = {
  en: {
    overview: "Overview & weather",
    crops: "Crop recommendations",
    execution: "Season plan",
    financials: "Financials",
  },
  bn: {
    overview: "সারাংশ ও আবহাওয়া",
    crops: "ফসলের সুপারিশ",
    execution: "মৌসুম পরিকল্পনা",
    financials: "আর্থিক হিসাব",
  },
  banglish: {
    overview: "Summary & weather",
    crops: "Foshol recommendation",
    execution: "Moushum plan",
    financials: "Arthik hisab",
  },
};

export default function ReportTabs({ activeStage, language, result, onSelect }: ReportTabsProps) {
  const activeTab = tabForStage(activeStage);
  const readiness: Record<ReportTabId, boolean> = {
    overview: Boolean(result?.farmProfile || result?.weather),
    crops: Boolean(result?.cropRankings?.length),
    execution: Boolean(result?.seasonPlan),
    financials: Boolean(result?.seasonPlan?.financials),
  };

  function handleKeyDown(event: KeyboardEvent<HTMLButtonElement>) {
    if (!['ArrowLeft', 'ArrowRight', 'Home', 'End'].includes(event.key)) return;
    const buttons = Array.from(event.currentTarget.parentElement?.querySelectorAll<HTMLButtonElement>('[role="tab"]') ?? []);
    if (!buttons.length) return;
    event.preventDefault();
    const currentIndex = buttons.indexOf(event.currentTarget);
    const nextIndex = event.key === "Home"
      ? 0
      : event.key === "End"
        ? buttons.length - 1
        : (currentIndex + (event.key === "ArrowRight" ? 1 : -1) + buttons.length) % buttons.length;
    buttons[nextIndex]?.focus({ preventScroll: true });
    buttons[nextIndex]?.click();
  }

  return (
    <nav
      aria-label={language === "bn" ? "প্রতিবেদনের অংশ" : "Report sections"}
      className="sticky top-[68px] z-20 mb-4 rounded-lg border border-gray-200 bg-white/95 p-1.5 backdrop-blur-sm dark:border-gray-800 dark:bg-gray-900/95"
    >
      <div role="tablist" className="grid grid-cols-2 gap-1 md:grid-cols-4">
        {(Object.keys(tabStages) as ReportTabId[]).map((tab) => {
          const selected = activeTab === tab;
          return (
            <button
              key={tab}
              type="button"
              role="tab"
              aria-selected={selected}
              aria-controls="agrisense-report-panel"
              tabIndex={selected ? 0 : -1}
              onClick={() => onSelect(tabStages[tab])}
              onKeyDown={handleKeyDown}
              className={`flex min-h-11 min-w-0 items-center justify-center gap-2 whitespace-nowrap rounded-md px-2 text-xs font-semibold leading-none outline-2 outline-offset-2 outline-transparent focus-visible:outline-brand-500 active:translate-y-px disabled:cursor-not-allowed disabled:opacity-50 sm:px-3 ${
                selected
                  ? "bg-gray-900 text-white dark:bg-white dark:text-gray-900"
                  : "text-gray-600 hover:bg-gray-50 hover:text-gray-900 dark:text-gray-300 dark:hover:bg-white/[0.06] dark:hover:text-white"
              }`}
            >
              <span className={`h-1.5 w-1.5 shrink-0 rounded-full ${readiness[tab] ? "bg-success-500" : "bg-gray-300 dark:bg-gray-600"}`} aria-hidden="true" />
              <span className="truncate">{labels[language][tab]}</span>
            </button>
          );
        })}
      </div>
    </nav>
  );
}

function tabForStage(stage: ViewStage): ReportTabId {
  if (stage === "crop_ranking") return "crops";
  if (stage === "season_plan" || stage === "scheduler") return "execution";
  if (stage === "financials" || stage === "scenario") return "financials";
  return "overview";
}
