import type { LeafDiagnosisResult } from "../../api/vision.js";
import type { WorkflowStage } from "../../api/agrisense.js";

export interface ChatMessage {
  role: "farmer" | "agent";
  text: string;
  diagnosis?: LeafDiagnosisResult;
}

export type Language = "en" | "bn" | "banglish";
export type ViewStage = WorkflowStage | "context" | "scheduler" | "scenario" | "trace";
export type VoiceStatus = "idle" | "recording" | "transcribing";

export interface FocusedStageMeta {
  title: string;
  subtitle: string;
  rubric: string;
  evidence: string;
  runLabel: string;
}

export interface WorkflowStageDefinition {
  id: ViewStage;
  label: string;
  tool: string;
  description: string;
}
