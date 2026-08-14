import { useMemo, useState, type SVGProps } from "react";
import { Link } from "react-router-dom";
import type { SeasonPlanTask } from "../../api/agrisense.js";
import type { Language } from "./types.js";
import { formatDate, formatMoney, marketplaceUrlForInput } from "./utils.js";

interface SeasonTimelineProps {
  tasks: SeasonPlanTask[];
  crop: string;
  language: Language;
}

const phaseOrder = ["all", "land-prep", "sowing", "fertilizer", "irrigation", "weed", "pest-check", "harvest"] as const;

const phaseLabels: Record<Language, Record<string, string>> = {
  en: {
    all: "All activities",
    "land-prep": "Land prep",
    sowing: "Sowing",
    fertilizer: "Fertilizer",
    irrigation: "Irrigation",
    weed: "Weed control",
    "pest-check": "Pest control",
    harvest: "Harvest",
  },
  bn: {
    all: "সব কাজ",
    "land-prep": "জমি প্রস্তুতি",
    sowing: "বপন",
    fertilizer: "সার",
    irrigation: "সেচ",
    weed: "আগাছা দমন",
    "pest-check": "পোকা দমন",
    harvest: "ফসল সংগ্রহ",
  },
  banglish: {
    all: "Shob kaj",
    "land-prep": "Jomi prostuti",
    sowing: "Bopon",
    fertilizer: "Shar",
    irrigation: "Sech",
    weed: "Agacha control",
    "pest-check": "Poka control",
    harvest: "Harvest",
  },
};

const copy: Record<Language, { activity: string; month: string; allMonths: string; showing: string; empty: string; cost: string; source: string }> = {
  en: { activity: "Activity", month: "Month", allMonths: "All months", showing: "Showing", empty: "No tasks match these filters.", cost: "Cost", source: "Source" },
  bn: { activity: "কাজের ধরন", month: "মাস", allMonths: "সব মাস", showing: "দেখানো হচ্ছে", empty: "এই ফিল্টারে কোনো কাজ নেই।", cost: "খরচ", source: "উৎস" },
  banglish: { activity: "Kajer dhoron", month: "Mash", allMonths: "Shob mash", showing: "Dekhacche", empty: "Ei filter-e kono kaj nei.", cost: "Khoroch", source: "Source" },
};

export default function SeasonTimeline({ tasks, crop, language }: SeasonTimelineProps) {
  const [phase, setPhase] = useState<string>("all");
  const [month, setMonth] = useState("all");
  const months = useMemo(() => Array.from(new Set(tasks.map((task) => task.startDate.slice(0, 7)))).sort(), [tasks]);
  const availablePhases = useMemo(() => new Set(tasks.map((task) => task.phase)), [tasks]);
  const filteredTasks = useMemo(
    () => tasks.filter((task) => (phase === "all" || task.phase === phase) && (month === "all" || task.startDate.startsWith(month))),
    [tasks, phase, month],
  );

  return (
    <div>
      <div className="rounded-lg border border-gray-200 bg-gray-50 p-3 dark:border-gray-800 dark:bg-white/[0.025]">
        <div className="flex flex-col gap-3 xl:flex-row xl:items-end xl:justify-between">
          <fieldset className="min-w-0">
            <legend className="mb-2 text-xs font-bold text-gray-900 dark:text-white">{copy[language].activity}</legend>
            <div className="flex flex-wrap gap-2">
              {phaseOrder.filter((item) => item === "all" || availablePhases.has(item)).map((item) => {
                const selected = phase === item;
                return (
                  <button
                    key={item}
                    type="button"
                    aria-pressed={selected}
                    onClick={() => setPhase(item)}
                    className={`min-h-11 whitespace-nowrap rounded-md border px-3 text-xs font-semibold outline-2 outline-offset-2 outline-transparent focus-visible:outline-brand-500 active:translate-y-px disabled:cursor-not-allowed disabled:opacity-50 ${
                      selected
                        ? "border-gray-900 bg-gray-900 text-white dark:border-white dark:bg-white dark:text-gray-900"
                        : "border-gray-200 bg-white text-gray-700 hover:border-brand-300 hover:text-brand-600 dark:border-gray-700 dark:bg-white/[0.03] dark:text-gray-200"
                    }`}
                  >
                    {phaseLabels[language][item] ?? item}
                  </button>
                );
              })}
            </div>
          </fieldset>

          <label className="w-full shrink-0 xl:w-52">
            <span className="mb-2 block text-xs font-bold text-gray-900 dark:text-white">{copy[language].month}</span>
            <select
              value={month}
              onChange={(event) => setMonth(event.target.value)}
              className="h-11 w-full rounded-md border border-gray-200 bg-white px-3 text-sm text-gray-800 outline-2 outline-offset-1 outline-transparent hover:border-gray-300 focus-visible:outline-brand-500 active:border-brand-400 disabled:cursor-not-allowed disabled:opacity-50 dark:border-gray-700 dark:bg-gray-900 dark:text-gray-100"
            >
              <option value="all">{copy[language].allMonths}</option>
              {months.map((value) => <option key={value} value={value}>{formatMonth(value, language)}</option>)}
            </select>
          </label>
        </div>
        <p className="mt-3 text-xs text-gray-500 dark:text-gray-400" aria-live="polite">
          {copy[language].showing} {filteredTasks.length} / {tasks.length}
        </p>
      </div>

      {filteredTasks.length === 0 ? (
        <div className="mt-4 rounded-lg border border-dashed border-gray-300 px-4 py-8 text-center text-sm text-gray-600 dark:border-gray-700 dark:text-gray-300">
          {copy[language].empty}
        </div>
      ) : (
        <ol className="relative mt-5 space-y-0 before:absolute before:bottom-5 before:left-[1.35rem] before:top-5 before:w-px before:bg-gray-200 dark:before:bg-gray-700">
          {filteredTasks.map((task, index) => (
            <li key={`${task.phase}-${task.startDate}-${task.title}-${index}`} className="relative grid grid-cols-[44px_minmax(0,1fr)] gap-3 pb-5 last:pb-0">
              <div className={`relative z-10 flex h-11 w-11 items-center justify-center rounded-full border ${phaseStyle(task.phase)}`} aria-hidden="true">
                <PhaseGlyph phase={task.phase} />
              </div>
              <article className={`min-w-0 rounded-lg border border-gray-200 bg-white p-4 dark:border-gray-800 dark:bg-white/[0.03] ${task.delayRecommended ? "ring-1 ring-warning-500/50" : ""}`}>
                <div className="flex flex-col gap-2 sm:flex-row sm:items-start sm:justify-between">
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="whitespace-nowrap rounded-md bg-gray-100 px-2 py-1 text-xs font-bold text-gray-700 dark:bg-white/[0.06] dark:text-gray-200">
                        {phaseLabels[language][task.phase] ?? task.phase}
                      </span>
                      {task.delayRecommended && (
                        <span className="whitespace-nowrap rounded-md bg-warning-50 px-2 py-1 text-xs font-bold text-warning-600 dark:bg-warning-500/10 dark:text-warning-400">
                          {language === "bn" ? "বিলম্ব বিবেচনা করুন" : language === "banglish" ? "Delay consider korun" : "Consider delay"}
                        </span>
                      )}
                    </div>
                    <h3 className="mt-2 break-words text-base font-bold text-gray-900 dark:text-white">{singleLanguageText(task.title, language)}</h3>
                    <p className="mt-1 text-sm leading-6 text-gray-600 dark:text-gray-300">{singleLanguageText(task.description, language)}</p>
                  </div>
                  <div className="shrink-0 text-sm font-semibold tabular-nums text-gray-700 dark:text-gray-200">
                    {formatDate(task.startDate)} – {formatDate(task.endDate)}
                  </div>
                </div>

                {task.inputs && task.inputs.length > 0 && (
                  <div className="mt-3 flex flex-wrap gap-2">
                    {task.inputs.map((input) => (
                      <Link
                        key={`${task.title}-${input.item}`}
                        to={marketplaceUrlForInput(input.item, input.quantity, input.unit, crop)}
                        className="whitespace-nowrap rounded-md border border-success-500/30 bg-success-50 px-2.5 py-1.5 text-xs font-semibold text-success-600 outline-2 outline-offset-2 outline-transparent hover:border-success-500 focus-visible:outline-brand-500 active:translate-y-px dark:bg-success-500/10 dark:text-success-400"
                      >
                        {input.item}: {input.quantity} {input.unit}
                      </Link>
                    ))}
                  </div>
                )}

                {task.weatherNote && (
                  <p className="mt-3 rounded-md bg-warning-50 px-3 py-2 text-sm font-medium text-warning-700 dark:bg-warning-500/10 dark:text-warning-400">
                    {singleLanguageText(task.weatherNote, language)}
                  </p>
                )}

                <div className="mt-3 flex flex-wrap gap-x-5 gap-y-1 border-t border-gray-100 pt-3 text-xs text-gray-500 dark:border-gray-800 dark:text-gray-400">
                  <span>{copy[language].source}: {task.source ?? "scheduler"}</span>
                  <span>{copy[language].cost}: {task.totalCostBdt ? formatMoney(task.totalCostBdt) : "—"}</span>
                  {task.growthStage && <span>{singleLanguageText(task.growthStage, language)}</span>}
                </div>
              </article>
            </li>
          ))}
        </ol>
      )}
    </div>
  );
}

function formatMonth(value: string, language: Language): string {
  const [year, month] = value.split("-").map(Number);
  return new Intl.DateTimeFormat(language === "bn" ? "bn-BD" : "en-BD", { month: "long", year: "numeric" }).format(new Date(Date.UTC(year, month - 1, 1)));
}

function singleLanguageText(value: string, language: Language): string {
  const parts = value.split(/\s+\/\s+/).map((part) => part.trim()).filter(Boolean);
  if (parts.length < 2) return value;
  const containsBangla = (part: string) => /[\u0980-\u09FF]/.test(part);
  if (language === "bn") return parts.find(containsBangla) ?? parts[parts.length - 1] ?? value;
  return parts.find((part) => !containsBangla(part)) ?? parts[0] ?? value;
}

function phaseStyle(phase: string): string {
  if (phase === "irrigation") return "border-brand-300 bg-brand-50 text-brand-600 dark:border-brand-500/40 dark:bg-brand-500/10 dark:text-brand-300";
  if (phase === "fertilizer" || phase === "land-prep") return "border-success-500/30 bg-success-50 text-success-600 dark:bg-success-500/10 dark:text-success-400";
  if (phase === "pest-check" || phase === "weed") return "border-warning-500/40 bg-warning-50 text-warning-600 dark:bg-warning-500/10 dark:text-warning-400";
  return "border-gray-300 bg-gray-100 text-gray-700 dark:border-gray-700 dark:bg-white/[0.06] dark:text-gray-200";
}

function PhaseGlyph({ phase }: { phase: string }) {
  const props: SVGProps<SVGSVGElement> = { width: 20, height: 20, viewBox: "0 0 24 24", fill: "none", stroke: "currentColor", strokeWidth: 1.8, strokeLinecap: "round", strokeLinejoin: "round" };
  if (phase === "irrigation") return <svg {...props}><path d="M12 3s6 6.2 6 11a6 6 0 0 1-12 0c0-4.8 6-11 6-11Z" /><path d="M9 15a3 3 0 0 0 3 2" /></svg>;
  if (phase === "fertilizer") return <svg {...props}><path d="M4 19h16M7 19c0-6 2-10 5-14 3 4 5 8 5 14M9 11h6M8 15h8" /></svg>;
  if (phase === "pest-check") return <svg {...props}><circle cx="12" cy="13" r="5" /><path d="M9 8V6a3 3 0 0 1 6 0v2M4 10h3M17 10h3M4 16h3M17 16h3M12 8v10" /></svg>;
  if (phase === "harvest") return <svg {...props}><path d="M5 20c6-1 10-5 14-14M8 17c-2-3-1-6 2-7M12 14c-2-3-1-6 2-7M16 10c-1-2 0-4 2-5" /></svg>;
  if (phase === "land-prep") return <svg {...props}><path d="M3 17h18M5 13h7l3 4M6 13l2-6h6l2 6M16 9h3l2 4" /><circle cx="8" cy="18" r="2" /><circle cx="18" cy="18" r="2" /></svg>;
  return <svg {...props}><path d="M12 21V10M12 14c-4 0-6-2-6-6 4 0 6 2 6 6ZM12 11c4 0 6-2 6-6-4 0-6 2-6 6Z" /></svg>;
}
