import { FormEvent, useEffect, useMemo, useRef, useState } from "react";
import { useSearchParams } from "react-router-dom";
import PageMeta from "../components/common/PageMeta.js";
import {
  getAgriSenseContext,
  getAgriSenseMemory,
  getAgriSenseWorkspace,
  sendAgriSenseMessage,
  simulateAgriSenseScenario,
  type AgriSenseWorkspace,
  type AgriSenseMessageResult,
  type ContextBundle,
  type IntakeProfile,
  type MemoryOutcome,
  type MemorySessionSummary,
  type ScenarioDeltas,
  type ScenarioSimulationResult,
  type TraceEvent,
  type WorkspaceFarmCard,
  type WorkspaceSuggestedAction,
  type WorkflowStage,
} from "../api/agrisense.js";
import { getOnboardingMe } from "../api/onboarding.js";
import { transcribeVoice } from "../api/voice.js";
import { diagnoseLeaf } from "../api/vision.js";
import { useAuth } from "../context/AuthContext.js";
import { useLanguage } from "../context/LanguageContext.js";
import AgriSenseChat from "../components/agrisense/AgriSenseChat.js";
import {
  getFocusedStageMeta,
  initialAgentText,
  languageLabels,
  stageLabels,
  starterMessages,
} from "../components/agrisense/config.js";
import { StageContent, TracePanel } from "../components/agrisense/ResultPanels.js";
import type { ChatMessage, Language, ViewStage, VoiceStatus } from "../components/agrisense/types.js";
import {
  buildProfileMessage,
  chooseWorkspaceFarmId,
  mapOnboardingToIntake,
  missingIntakeFields,
  mostCompleteProfile,
  normalizeStage,
  profileSummary,
  resultFromWorkspace,
  roundCoord,
} from "../components/agrisense/utils.js";
import {
  FocusedStageControlPanel,
  FocusedStageHero,
  MemoryPanel,
  RubricCoverageStrip,
  WorkflowStageSidebar,
  WorkspaceResumePanel,
} from "../components/agrisense/WorkspacePanels.js";

export default function AgriSense() {
  const { user } = useAuth();
  const { language: uiLanguage, setLanguage: setUiLanguage } = useLanguage();
  const [searchParams, setSearchParams] = useSearchParams();
  const [languageOverride, setLanguageOverride] = useState<"banglish" | null>(null);
  const language: Language = languageOverride ?? uiLanguage;
  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      role: "agent",
      text: initialAgentText[uiLanguage],
    },
  ]);
  const [input, setInput] = useState("");
  const [sessionId, setSessionId] = useState<string | undefined>();
  const [farmerId, setFarmerId] = useState<string | undefined>();
  const [farmId, setFarmId] = useState<string | undefined>();
  const [dataUserId, setDataUserId] = useState<string | undefined>();
  const [result, setResult] = useState<AgriSenseMessageResult | null>(null);
  const [trace, setTrace] = useState<TraceEvent[]>([]);
  const [useMemory, setUseMemory] = useState(true);
  const [rememberedOutcomes, setRememberedOutcomes] = useState<MemoryOutcome[]>([]);
  const [memorySessions, setMemorySessions] = useState<MemorySessionSummary[]>([]);
  const [contextBundle, setContextBundle] = useState<ContextBundle | null>(null);
  const [workspace, setWorkspace] = useState<AgriSenseWorkspace | null>(null);
  const [selectedWorkspaceFarmId, setSelectedWorkspaceFarmId] = useState<string | undefined>();
  const [scenarioResult, setScenarioResult] = useState<ScenarioSimulationResult | null>(null);
  const [ignoredOutcomeIds, setIgnoredOutcomeIds] = useState<string[]>([]);
  const [geoPoint, setGeoPoint] = useState<{ latitude: number; longitude: number } | null>(null);
  const [voiceStatus, setVoiceStatus] = useState<VoiceStatus>("idle");
  const [voiceTranscript, setVoiceTranscript] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [onboardingProfile, setOnboardingProfile] = useState<IntakeProfile | null>(null);
  const [chatOpen, setChatOpen] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);
  const leafInputRef = useRef<HTMLInputElement>(null);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const audioChunksRef = useRef<Blob[]>([]);
  const recordingTimeoutRef = useRef<number | undefined>(undefined);

  const activeStage = normalizeStage(searchParams.get("stage"));
  const identityMatchesState = dataUserId === user?.id;
  const workspaceResult = useMemo(
    () => identityMatchesState ? resultFromWorkspace(workspace, selectedWorkspaceFarmId, activeStage) : null,
    [identityMatchesState, workspace, selectedWorkspaceFarmId, activeStage],
  );
  const renderedResult = identityMatchesState ? result ?? workspaceResult : null;
  const activePlan = renderedResult?.seasonPlan;
  // Fall back to the farm the user already filled during onboarding so the
  // profile panel is pre-populated instead of showing everything as "Missing".
  const fallbackProfile = mostCompleteProfile(workspaceResult?.farmProfile, identityMatchesState ? onboardingProfile : null);
  const profile = mostCompleteProfile(result?.farmProfile, fallbackProfile) ?? undefined;
  const displayMissingFields =
    profile === result?.farmProfile && result?.missingFields
      ? result.missingFields
      : profile === workspaceResult?.farmProfile && workspaceResult?.missingFields
        ? workspaceResult.missingFields
        : missingIntakeFields(profile);

  useEffect(() => {
    let cancelled = false;
    setOnboardingProfile(null);
    if (!user?.id) return;
    getOnboardingMe()
      .then((me) => {
        if (cancelled || me.role !== "user" || !me.onboarding) return;
        setOnboardingProfile(mapOnboardingToIntake(me.onboarding));
      })
      .catch(() => undefined);
    return () => {
      cancelled = true;
    };
  }, [user?.id]);

  // Restore the last completed plan so context (weather, crops, plan, finance)
  // survives a page reload and downstream modules like scenario keep working.
  useEffect(() => {
    setSessionId(undefined);
    setFarmerId(undefined);
    setFarmId(undefined);
    setResult(null);
    setTrace([]);
    setWorkspace(null);
    setSelectedWorkspaceFarmId(undefined);
    setScenarioResult(null);
    setRememberedOutcomes([]);
    setMemorySessions([]);
    setContextBundle(null);
    setIgnoredOutcomeIds([]);
    setMessages([{ role: "agent", text: initialAgentText[uiLanguage] }]);
    setDataUserId(user?.id);

    if (!user?.id) return;

    const planRaw = localStorage.getItem(userStorageKey("agrisense.latestPlan", user.id));
    try {
      const stored = planRaw ? JSON.parse(planRaw) as AgriSenseMessageResult : null;
      if (stored?.seasonPlan) setResult(stored);
    } catch {
      localStorage.removeItem(userStorageKey("agrisense.latestPlan", user.id));
    }

    const sessionRaw = localStorage.getItem(userStorageKey("agrisense.sessionContext", user.id));
    try {
      const stored = sessionRaw ? JSON.parse(sessionRaw) as { sessionId?: string; farmerId?: string; farmId?: string; language?: Language } : null;
      if (!stored) return;
      setSessionId(stored.sessionId);
      setFarmerId(stored.farmerId);
      setFarmId(stored.farmId);
      if (stored.language === "banglish") setLanguageOverride("banglish");
    } catch {
      localStorage.removeItem(userStorageKey("agrisense.sessionContext", user.id));
    }
  }, [user?.id]);

  useEffect(() => {
    setLanguageOverride(null);
  }, [uiLanguage]);

  useEffect(() => {
    if (!user?.id || dataUserId !== user.id || (!sessionId && !farmerId && !farmId)) return;
    localStorage.setItem(userStorageKey("agrisense.sessionContext", user.id), JSON.stringify({ sessionId, farmerId, farmId, language }));
  }, [user?.id, dataUserId, sessionId, farmerId, farmId, language]);

  useEffect(() => {
    document.documentElement.lang = language === "bn" ? "bn" : "en";
    document.documentElement.classList.toggle("lang-bn", language === "bn");
  }, [language]);

  useEffect(() => {
    if (!identityMatchesState) return;
    let cancelled = false;
    getAgriSenseWorkspace({ userId: user?.id, farmerId, farmId, sessionId, limit: 8 })
      .then((nextWorkspace) => {
        if (cancelled) return;
        setWorkspace(nextWorkspace);
        const preferredFarmId = chooseWorkspaceFarmId(nextWorkspace, activeStage, selectedWorkspaceFarmId ?? farmId);
        setSelectedWorkspaceFarmId(preferredFarmId);
        if (!farmerId && !farmId && !sessionId && preferredFarmId) {
          const first = nextWorkspace.farmCards.find((card) => card.farmId === preferredFarmId);
          if (!first) return;
          setFarmerId(first.farmerId);
          setFarmId(first.farmId);
          setSessionId(first.sessionId);
        }
      })
      .catch(() => {
        if (!cancelled) setWorkspace(null);
      });
    return () => {
      cancelled = true;
    };
  }, [identityMatchesState, user?.id, farmerId, farmId, sessionId, activeStage, selectedWorkspaceFarmId]);

  useEffect(() => {
    if (!identityMatchesState) return;
    if (!useMemory) return;
    if (!user?.id && !farmerId && !farmId) return;
    let cancelled = false;
    Promise.all([
      getAgriSenseMemory({ userId: user?.id, farmerId, farmId, limit: 8 }),
      getAgriSenseContext({ userId: user?.id, farmerId, farmId, sessionId, language, limit: 8 }),
    ])
      .then(([memory, context]) => {
        if (cancelled) return;
        setRememberedOutcomes(memory.outcomes.filter((outcome) => !ignoredOutcomeIds.includes(outcome.id)));
        setMemorySessions(memory.sessions);
        setContextBundle(context);
      })
      .catch(() => {
        if (!cancelled) {
          setRememberedOutcomes([]);
          setMemorySessions([]);
        }
      });
    return () => {
      cancelled = true;
    };
  }, [identityMatchesState, user?.id, farmerId, farmId, sessionId, language, useMemory, ignoredOutcomeIds]);

  useEffect(() => {
    return () => {
      if (recordingTimeoutRef.current) window.clearTimeout(recordingTimeoutRef.current);
      mediaRecorderRef.current?.stream.getTracks().forEach((track) => track.stop());
    };
  }, []);

  async function submitMessage(
    messageText = input,
    workflowStage: WorkflowStage = "full",
    acceptedOutcomeIds?: string[],
    overrides: { sessionId?: string; farmerId?: string; farmId?: string } = {},
  ) {
    const text = messageText.trim();
    if (!text || loading) return;

    setInput("");
    setError(null);
    setLoading(true);
    setMessages((current) => [...current, { role: "farmer", text }]);

    try {
      const response = await sendAgriSenseMessage({
        message: text,
        sessionId: overrides.sessionId ?? sessionId,
        farmerId: overrides.farmerId ?? farmerId,
        farmId: overrides.farmId ?? farmId,
        userId: user?.id,
        preferredLanguage: language,
        useMemory,
        acceptedOutcomeIds,
        ignoredOutcomeIds,
        workflowStage,
        triggerReason: workflowStage === "weather" ? "weather_refreshed" : workflowStage === "full" ? "user_requested_replan" : undefined,
        latitude: geoPoint?.latitude,
        longitude: geoPoint?.longitude,
      });

      setSessionId(response.sessionId);
      setFarmerId(response.farmerId);
      setFarmId(response.farmId);
      // A KB Q&A turn is a chat answer only — keep the current plan/ranking on screen.
      if (!response.answerOnly) setResult(response);
      setSelectedWorkspaceFarmId(response.farmId);
      if (response.context) {
        setContextBundle(response.context);
      }
      if (response.rememberedOutcomes) {
        setRememberedOutcomes(response.rememberedOutcomes.filter((outcome) => !ignoredOutcomeIds.includes(outcome.id)));
      }
      if (response.seasonPlan) {
        if (user?.id) {
          localStorage.setItem(userStorageKey("agrisense.latestPlan", user.id), JSON.stringify(response));
        }
      }
      getAgriSenseWorkspace({ userId: user?.id, farmerId: response.farmerId, farmId: response.farmId, sessionId: response.sessionId, limit: 8 })
        .then(setWorkspace)
        .catch(() => undefined);
      setTrace((current) => [...current, ...response.trace]);
      setMessages((current) => [
        ...current,
        { role: "agent", text: response.assistantMessage },
      ]);
    } catch (err) {
      const message = err instanceof Error ? err.message : "Failed to run AgriSense";
      setError(message);
      setMessages((current) => [...current, { role: "agent", text: message }]);
    } finally {
      setLoading(false);
      inputRef.current?.focus();
    }
  }

  function handleSubmit(event: FormEvent) {
    event.preventDefault();
    void submitMessage();
  }

  function useDeviceLocation() {
    if (!navigator.geolocation) {
      setError("Device geolocation is not available in this browser.");
      return;
    }
    setError(null);
    navigator.geolocation.getCurrentPosition(
      (position) => setGeoPoint({
        latitude: roundCoord(position.coords.latitude),
        longitude: roundCoord(position.coords.longitude),
      }),
      (err) => setError(err.message || "Could not read device location."),
      { enableHighAccuracy: true, timeout: 10000, maximumAge: 300000 },
    );
  }

  async function startVoiceRecording() {
    if (voiceStatus !== "idle" || loading) return;
    if (!navigator.mediaDevices?.getUserMedia || typeof MediaRecorder === "undefined") {
      setError("Voice recording is not supported in this browser.");
      return;
    }

    setError(null);
    setVoiceTranscript(null);

    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const mimeType = MediaRecorder.isTypeSupported("audio/webm;codecs=opus") ? "audio/webm;codecs=opus" : "audio/webm";
      const recorder = new MediaRecorder(stream, { mimeType });
      audioChunksRef.current = [];
      mediaRecorderRef.current = recorder;

      recorder.ondataavailable = (event) => {
        if (event.data.size > 0) audioChunksRef.current.push(event.data);
      };
      recorder.onerror = () => {
        setError("Voice recording failed. Please try again or type the message.");
        setVoiceStatus("idle");
        stream.getTracks().forEach((track) => track.stop());
      };
      recorder.onstop = () => {
        if (recordingTimeoutRef.current) {
          window.clearTimeout(recordingTimeoutRef.current);
          recordingTimeoutRef.current = undefined;
        }
        stream.getTracks().forEach((track) => track.stop());
        void transcribeRecordedAudio();
      };

      recorder.start();
      setVoiceStatus("recording");
      recordingTimeoutRef.current = window.setTimeout(() => {
        if (mediaRecorderRef.current?.state === "recording") {
          mediaRecorderRef.current.stop();
        }
      }, 60_000);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Microphone permission was denied.");
      setVoiceStatus("idle");
    }
  }

  function stopVoiceRecording() {
    if (mediaRecorderRef.current?.state === "recording") {
      mediaRecorderRef.current.stop();
    }
  }

  async function transcribeRecordedAudio() {
    const audio = new Blob(audioChunksRef.current, { type: "audio/webm" });
    audioChunksRef.current = [];
    mediaRecorderRef.current = null;
    if (!audio.size) {
      setVoiceStatus("idle");
      setError("No voice audio was recorded.");
      return;
    }

    setVoiceStatus("transcribing");
    try {
      const response = await transcribeVoice({
        audio,
        language,
        sessionId,
        farmerId,
        farmId,
      });
      setInput(response.transcript);
      setVoiceTranscript(response.transcript);
      setTrace((current) => [...current, ...response.trace]);
      inputRef.current?.focus();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Voice transcription failed.");
    } finally {
      setVoiceStatus("idle");
    }
  }

  async function diagnoseLeafPhoto(file: File) {
    if (loading) return;
    setError(null);
    setLoading(true);
    setMessages((current) => [...current, { role: "farmer", text: "🍃 Sent a leaf photo for diagnosis." }]);
    try {
      const diagnosis = await diagnoseLeaf({
        file,
        farmId,
        sessionId,
        crop: result?.seasonPlan?.crop,
        locationText: profile?.locationText,
        areaAcres: profile?.sizeAcres,
        language,
      });
      setTrace((current) => [...current, ...diagnosis.trace]);
      const summary = diagnosis.healthy
        ? `No disease detected (${Math.round(diagnosis.confidence * 100)}% confidence). Keep monitoring the crop.`
        : `${diagnosis.disease} on ${diagnosis.crop} — ${Math.round(diagnosis.confidence * 100)}% confidence, ${diagnosis.severity} severity.`;
      setMessages((current) => [...current, { role: "agent", text: summary, diagnosis }]);
    } catch (err) {
      const message = err instanceof Error ? err.message : "Leaf diagnosis failed.";
      setError(message);
      setMessages((current) => [...current, { role: "agent", text: message }]);
    } finally {
      setLoading(false);
    }
  }

  function selectStage(stage: ViewStage) {
    setSearchParams(stage === "full" ? {} : { stage });
  }

  function runStage(stage: ViewStage) {
    selectStage(stage);
    if (stage === "trace" || stage === "context" || stage === "scheduler" || stage === "scenario") return;
    const message = stage === "intake"
      ? "continue intake"
      : `continue from ${stageLabels[stage]}`;
    void submitMessage(message, stage);
  }

  function selectWorkspaceFarm(card: WorkspaceFarmCard) {
    setSelectedWorkspaceFarmId(card.farmId);
    setSessionId(card.sessionId);
    setFarmerId(card.farmerId);
    setFarmId(card.farmId);
    setResult(null);
    setMessages((current) => current.length <= 1 ? current : [
      ...current,
      { role: "agent", text: `Loaded saved farm: ${profileSummary(card.profile)}.` },
    ]);
  }

  function runWorkspaceAction(action: WorkspaceSuggestedAction) {
    if (action.farmId) setSelectedWorkspaceFarmId(action.farmId);
    setSessionId(action.sessionId);
    setFarmerId(action.farmerId);
    setFarmId(action.farmId);
    const stage = action.workflowStage ?? "full";
    const message = action.id === "complete_intake"
      ? "continue intake"
      : `continue from ${stageLabels[stage] ?? "Full Run"}`;
    void submitMessage(message, stage, undefined, {
      sessionId: action.sessionId,
      farmerId: action.farmerId,
      farmId: action.farmId,
    });
  }

  function ignoreOutcome(id: string) {
    setIgnoredOutcomeIds((current) => current.includes(id) ? current : [...current, id]);
    setRememberedOutcomes((current) => current.filter((outcome) => outcome.id !== id));
  }

  function useOutcome(outcome: MemoryOutcome) {
    void submitMessage(
      `Use remembered context: ${outcome.title}`,
      "full",
      [outcome.id],
    );
  }

  async function runScenario(message: string, deltas?: ScenarioDeltas) {
    // Use the currently displayed plan (a fresh run, a restored plan, or one
    // loaded from a saved farm) — not only the live `result` — so scenario works
    // after a reload or when navigating straight to this module.
    const baseline = renderedResult;
    if (!baseline?.weather || !baseline.cropRankings?.length || !baseline.seasonPlan) {
      setError("Run a complete AgriSense plan before scenario simulation.");
      return;
    }
    setError(null);
    setLoading(true);
    setMessages((current) => [...current, { role: "farmer", text: message }]);
    try {
      const simulation = await simulateAgriSenseScenario({
        sessionId,
        farmerId,
        farmId,
        userId: user?.id,
        preferredLanguage: language,
        selectedCrop: baseline.seasonPlan.crop,
        message,
        deltas,
        baseline,
      });
      setScenarioResult(simulation);
      setTrace((current) => [...current, ...simulation.trace]);
      setMessages((current) => [...current, { role: "agent", text: simulation.recommendation }]);
      selectStage("scenario");
    } catch (err) {
      const text = err instanceof Error ? err.message : "Scenario simulation failed";
      setError(text);
      setMessages((current) => [...current, { role: "agent", text }]);
    } finally {
      setLoading(false);
    }
  }

  const isFullStage = activeStage === "full";
  const stageMeta = getFocusedStageMeta(activeStage, language);
  const canRunFocusedStage = activeStage !== "trace" && activeStage !== "context" && activeStage !== "scheduler" && activeStage !== "scenario";
  // Farmers get a clean chat + results view. The full judge-facing workspace
  // (rubric strip, workflow grid, memory/trace/workspace panels) is opt-in via
  // ?advanced=1 so it stays available without overwhelming the end user.
  const advanced = searchParams.get("advanced") === "1";

  const renderChat = (onClose?: () => void, className?: string) => (
    <AgriSenseChat
      messages={messages}
      input={input}
      language={language}
      loading={loading}
      voiceStatus={voiceStatus}
      voiceTranscript={voiceTranscript}
      inputRef={inputRef}
      leafInputRef={leafInputRef}
      onInputChange={setInput}
      onSubmit={handleSubmit}
      onLeafSelected={(file) => void diagnoseLeafPhoto(file)}
      onVoiceClick={voiceStatus === "recording" ? stopVoiceRecording : () => void startVoiceRecording()}
      onClose={onClose}
      className={className}
    />
  );

  return (
    <>
      <PageMeta
        title={`${stageMeta.title} · AgriSense`}
        description={stageMeta.subtitle}
      />

      <div className="mb-5 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="min-w-0 text-2xl font-semibold text-gray-900 [overflow-wrap:anywhere] dark:text-white">
            {stageMeta.title}
          </h1>
          <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">
            {stageMeta.subtitle}
          </p>
        </div>
        <div className="flex rounded-lg border border-gray-200 bg-white p-1 dark:border-gray-800 dark:bg-white/[0.03]">
          {(Object.keys(languageLabels) as Language[]).map((option) => (
            <button
              key={option}
              type="button"
              onClick={() => {
                setLanguageOverride(option === "banglish" ? "banglish" : null);
                if (option !== "banglish") setUiLanguage(option);
                if (messages.length === 1 && messages[0]?.role === "agent") {
                  setMessages([{ role: "agent", text: initialAgentText[option] }]);
                }
              }}
              aria-pressed={language === option}
              className={`min-h-11 whitespace-nowrap rounded-md px-3 py-1.5 text-xs font-medium outline-2 outline-offset-2 outline-transparent focus-visible:outline-brand-500 active:translate-y-px disabled:cursor-not-allowed disabled:opacity-50 ${
                language === option
                  ? "bg-brand-500 text-white"
                  : "text-gray-600 hover:bg-gray-50 dark:text-gray-300 dark:hover:bg-white/[0.06]"
              }`}
            >
              {languageLabels[option]}
            </button>
          ))}
        </div>
      </div>

      {error && (
        <div className="mb-4 rounded-lg border border-error-500/30 bg-error-50 px-4 py-3 text-sm text-error-600 dark:bg-error-500/10 dark:text-error-500">
          {error}
        </div>
      )}

      {/* Use the farm the user already filled during onboarding — one click to advice. */}
      {messages.length <= 1 && onboardingProfile && (
        <button
          type="button"
          onClick={() => void submitMessage(buildProfileMessage(onboardingProfile))}
          disabled={loading}
          className="mb-4 w-full rounded-lg bg-brand-500 px-4 py-3 text-sm font-semibold text-white outline-2 outline-offset-2 outline-transparent hover:bg-brand-600 focus-visible:outline-brand-500 active:translate-y-px disabled:cursor-not-allowed disabled:opacity-50"
        >
          {loading ? "..." : `Get advice for my farm${onboardingProfile.locationText ? ` (${onboardingProfile.locationText})` : ""}`}
        </button>
      )}

      {/* Quick examples — shown only before the first question so they don't clutter. */}
      {messages.length <= 1 && !onboardingProfile && (
        <div className="mb-4 flex flex-wrap gap-2">
          {starterMessages.map((starter) => (
            <button
              key={starter}
              type="button"
              onClick={() => void submitMessage(starter)}
              disabled={loading}
              className="rounded-lg border border-gray-200 bg-white px-3 py-2 text-xs font-medium text-gray-700 hover:bg-gray-50 disabled:opacity-60 dark:border-gray-800 dark:bg-white/[0.03] dark:text-gray-200"
            >
              {starter}
            </button>
          ))}
          <button
            type="button"
            onClick={useDeviceLocation}
            className="rounded-lg border border-gray-200 bg-white px-3 py-2 text-xs font-medium text-gray-700 hover:bg-gray-50 dark:border-gray-800 dark:bg-white/[0.03] dark:text-gray-200"
          >
            {geoPoint ? `GPS ${geoPoint.latitude.toFixed(3)}, ${geoPoint.longitude.toFixed(3)}` : "Use Device GPS"}
          </button>
        </div>
      )}

      {/* Judge-facing workspace — opt-in via ?advanced=1, hidden from farmers. */}
      {advanced && (isFullStage ? (
        <>
          <RubricCoverageStrip />
          <WorkspaceResumePanel
            activeStage={activeStage}
            workspace={workspace}
            selectedFarmId={selectedWorkspaceFarmId}
            onSelectFarm={selectWorkspaceFarm}
            onRunAction={runWorkspaceAction}
          />

          <MemoryPanel
            useMemory={useMemory}
            outcomes={rememberedOutcomes}
            sessions={memorySessions}
            onToggle={setUseMemory}
            onUse={useOutcome}
            onIgnore={ignoreOutcome}
            onViewTrace={() => selectStage("trace")}
          />
        </>
      ) : (
        <FocusedStageHero
          activeStage={activeStage}
          meta={stageMeta}
          profile={profile}
          result={renderedResult}
          traceCount={trace.length}
          onRun={() => {
            if (canRunFocusedStage) runStage(activeStage);
            else if (activeStage === "scenario") selectStage("scenario");
            else if (activeStage === "trace") selectStage("trace");
          }}
          loading={loading}
        />
      ))}

      {/* Simple run bar for a single module in the farmer view. */}
      {!advanced && !isFullStage && (
        <div className="mb-4 flex items-center justify-between gap-3 rounded-lg border border-gray-200 bg-white px-4 py-3 dark:border-gray-800 dark:bg-white/[0.03]">
          <p className="text-sm font-medium text-gray-800 dark:text-gray-100">{stageMeta.title}</p>
          <button
            type="button"
            onClick={() => {
              if (canRunFocusedStage) runStage(activeStage);
              else if (activeStage === "scenario") selectStage("scenario");
              else if (activeStage === "trace") selectStage("trace");
            }}
            disabled={loading || activeStage === "trace" || activeStage === "context" || activeStage === "scheduler"}
            className="h-10 shrink-0 rounded-lg bg-brand-500 px-4 text-sm font-medium text-white hover:bg-brand-600 disabled:cursor-not-allowed disabled:opacity-50"
          >
            {loading ? "Running..." : stageMeta.runLabel}
          </button>
        </div>
      )}

      <div className={`grid min-h-[560px] grid-cols-1 gap-4 ${advanced ? "xl:grid-cols-[minmax(280px,0.85fr)_minmax(0,1.45fr)_minmax(320px,0.95fr)]" : "grid-cols-1"}`}>
        {advanced && renderChat(undefined, "min-h-[560px] rounded-lg dark:bg-white/[0.03]")}

        <main className="space-y-4">
          {advanced && isFullStage && (
            <WorkflowStageSidebar
              activeStage={activeStage}
              result={renderedResult}
              loading={loading}
              onSelect={selectStage}
              onRun={runStage}
            />
          )}
          <StageContent
            activeStage={activeStage}
            profile={profile}
            missingFields={displayMissingFields}
            result={renderedResult}
            activePlan={activePlan}
            context={contextBundle ?? renderedResult?.context}
            scenarioResult={scenarioResult}
            loading={loading}
            onSimulateScenario={runScenario}
            language={language}
            onSelectStage={selectStage}
          />
        </main>

        {advanced && (
          <aside className="space-y-4">
            {!isFullStage && (
              <FocusedStageControlPanel
                activeStage={activeStage}
                meta={stageMeta}
                profile={profile}
                workspace={workspace}
                selectedFarmId={selectedWorkspaceFarmId}
                useMemory={useMemory}
                outcomes={rememberedOutcomes}
                onToggleMemory={setUseMemory}
                onUseMemory={useOutcome}
                onRun={() => {
                  if (canRunFocusedStage) runStage(activeStage);
                }}
                loading={loading}
              />
            )}
            <TracePanel trace={trace} />
          </aside>
        )}
      </div>

      {/* Farmer view: chat lives in a floating button + modal so results get full width. */}
      {!advanced && (
        <>
          <button
            type="button"
            onClick={() => setChatOpen(true)}
            aria-label="Ask AgriSense"
            className="fixed bottom-6 right-6 z-40 flex h-14 w-14 items-center justify-center rounded-full bg-brand-500 text-2xl text-white shadow-lg transition hover:bg-brand-600"
          >
            💬
            {loading && <span className="absolute right-1 top-1 h-3 w-3 animate-ping rounded-full bg-white" />}
          </button>

          {chatOpen && (
            <div className="fixed inset-0 z-50 flex items-stretch justify-end sm:items-end sm:p-6" role="dialog" aria-modal="true" aria-label="Ask AgriSense">
              <button type="button" aria-label="Close chat" className="absolute inset-0 h-full w-full cursor-default bg-black/40" onClick={() => setChatOpen(false)} />
              <div className="relative flex h-full w-full sm:h-[600px] sm:max-h-[85vh] sm:w-[420px]">
                {renderChat(() => setChatOpen(false), "h-full w-full shadow-2xl sm:rounded-2xl")}
              </div>
            </div>
          )}
        </>
      )}
    </>
  );
}

function userStorageKey(base: string, userId: string): string {
  return `${base}.${userId}`;
}
