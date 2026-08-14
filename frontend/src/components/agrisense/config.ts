import type { FocusedStageMeta, Language, ViewStage, WorkflowStageDefinition } from "./types.js";

export const starterMessages = [
  "I have 2 acres in Gazipur, what should I plant?",
  "amar 2 acre jomi Gazipur e, bele doash mati, brishti er pani, budget 45k, Aman",
  "আমার গাজীপুরে ২ একর জমি, বেলে দোআঁশ মাটি, বৃষ্টির পানি, বাজেট ৪৫ হাজার, আমন",
  "2 acres in Gazipur, sandy loam, rainfed, budget 45k, Aman",
];

export const languageLabels: Record<Language, string> = {
  en: "English",
  banglish: "Banglish",
  bn: "বাংলা",
};

export const initialAgentText: Record<Language, string> = {
  en: "Tell me what you know about the farm. I will ask only for the missing details.",
  banglish: "Farm niye ja janen bolun. Ami sudhu missing details jiggesh korbo.",
  bn: "খামার সম্পর্কে যা জানেন বলুন। আমি শুধু যে তথ্যগুলো নেই সেগুলো জিজ্ঞেস করব।",
};

export const workflowStages: WorkflowStageDefinition[] = [
  { id: "intake", label: "Intake", tool: "memory + gaps", description: "Recover profile from memory and ask only for missing fields." },
  { id: "context", label: "Context", tool: "context.hydrate", description: "Fetch cached user memory, prior analyses, profile, and KB sources." },
  { id: "weather", label: "Weather", tool: "weather.fetch", description: "Refresh live weather for the farm location." },
  { id: "evidence", label: "Evidence", tool: "rag.retrieve", description: "Retrieve agronomic context for the profile and weather." },
  { id: "crop_ranking", label: "Crop Ranking", tool: "crop.rank", description: "Rank crops from profile, weather, budget, and evidence." },
  { id: "season_plan", label: "Season Plan", tool: "season.plan", description: "Generate dated farming actions for the selected crop." },
  { id: "scheduler", label: "Fertigation", tool: "fertigation.schedule", description: "Inspect FRG fertilizer splits, irrigation checkpoints, organic options, and costs." },
  { id: "financials", label: "Financial Projection", tool: "finance.calculate", description: "Inspect costs, profit, ROI, and break-even." },
  { id: "scenario", label: "Scenario", tool: "scenario.simulate", description: "Simulate rainfall, budget, price, cost, or yield shocks and compare changed numbers." },
  { id: "trace", label: "Agent Trace", tool: "trace.read", description: "Inspect every tool call, parameter, and raw response." },
  { id: "full", label: "Full Run", tool: "agent.plan", description: "Run the complete agent workflow end to end." },
];

export const stageLabels = Object.fromEntries(workflowStages.map((stage) => [stage.id, stage.label])) as Record<ViewStage, string>;

export const focusedStageMeta: Record<ViewStage, FocusedStageMeta> = {
  full: {
    title: "AgriSense Full",
    subtitle: "Complete agentic flow from conversational intake through weather, RAG, crop ranking, season plan, finance, memory, and trace.",
    rubric: "Tier 0 + advanced overview",
    evidence: "One place for the judge to run the end-to-end workflow and inspect every intermediate output.",
    runLabel: "Run full workflow",
  },
  intake: {
    title: "Conversational Intake",
    subtitle: "Collects only the missing farm facts: location, farm size, soil, water, budget, and target season.",
    rubric: "Criterion 1",
    evidence: "Shows required-field completion, follow-up state, saved profile, and prior intake history.",
    runLabel: "Continue intake",
  },
  context: {
    title: "Context & Memory",
    subtitle: "Hydrates cached farm profile, mem0 outcomes, prior sessions, and tenant/hub knowledge context.",
    rubric: "Persistent memory",
    evidence: "Shows what was remembered from older sessions before advice is generated.",
    runLabel: "Hydrate context",
  },
  weather: {
    title: "Live Weather Grounding",
    subtitle: "Uses the farm location to fetch real rainfall, temperature, humidity, ET0, and map context.",
    rubric: "Criterion 2",
    evidence: "Displays provider, returned weather values, map, and trace values used downstream.",
    runLabel: "Refresh weather",
  },
  evidence: {
    title: "RAG Evidence",
    subtitle: "Retrieves agronomic sources for crop, fertilizer, pest, weather, and season-plan advice.",
    rubric: "Criterion 7",
    evidence: "Shows citations and snippets so recommendations are grounded in KB retrieval.",
    runLabel: "Retrieve evidence",
  },
  crop_ranking: {
    title: "Crop Recommendation",
    subtitle: "Ranks at least three candidate crops with suitability, water need, risk, and profit estimates.",
    rubric: "Criterion 3",
    evidence: "Shows crop cards and comparison metrics from profile, weather, and retrieved evidence.",
    runLabel: "Rank crops",
  },
  season_plan: {
    title: "Season Plan",
    subtitle: "Builds a dated crop calendar from land preparation to harvest with inputs and checkpoints.",
    rubric: "Criterion 4",
    evidence: "Shows sowing, fertilizer, irrigation, weed, pest, and harvest windows with reasons.",
    runLabel: "Generate plan",
  },
  scheduler: {
    title: "Fertilizer & Irrigation Scheduler",
    subtitle: "Breaks down quantities, growth-stage timing, organic alternatives, weather warnings, and cost.",
    rubric: "Tier 1 scheduler",
    evidence: "Shows FRG-derived inputs, irrigation events, rain-delay warnings, and task-level costs.",
    runLabel: "Open scheduler",
  },
  financials: {
    title: "Financial Projection",
    subtitle: "Shows itemized costs, expected yield, revenue, net profit, ROI, and break-even math.",
    rubric: "Criterion 5",
    evidence: "Displays inspectable formulas and cost rows so changed inputs produce changed outputs.",
    runLabel: "Calculate finance",
  },
  scenario: {
    title: "Scenario Simulation",
    subtitle: "Recalculates the plan when rainfall, budget, price, cost, or yield assumptions change.",
    rubric: "Tier 1 scenario",
    evidence: "Shows baseline vs revised numbers, deltas, and scenario trace.",
    runLabel: "Simulate scenario",
  },
  trace: {
    title: "Visible Agent Trace",
    subtitle: "Exposes tool calls, parameters, latency, raw returns, and source IDs for audit.",
    rubric: "Criterion 8",
    evidence: "Lets a judge verify weather, RAG, finance, and plan numbers came from real calls.",
    runLabel: "Open trace",
  },
};
