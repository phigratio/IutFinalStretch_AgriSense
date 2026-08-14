import type { FormEvent, RefObject } from "react";
import LeafResult from "../vision/LeafResult.js";
import { ArrowUpIcon, MicIcon, StopIcon } from "../../icons/index.js";
import type { ChatMessage, Language, VoiceStatus } from "./types.js";

interface AgriSenseChatProps {
  messages: ChatMessage[];
  input: string;
  language: Language;
  loading: boolean;
  voiceStatus: VoiceStatus;
  voiceTranscript: string | null;
  inputRef: RefObject<HTMLInputElement | null>;
  leafInputRef: RefObject<HTMLInputElement | null>;
  onInputChange: (value: string) => void;
  onSubmit: (event: FormEvent<HTMLFormElement>) => void;
  onLeafSelected: (file: File) => void;
  onVoiceClick: () => void;
  onClose?: () => void;
  className?: string;
}

export default function AgriSenseChat({
  messages,
  input,
  language,
  loading,
  voiceStatus,
  voiceTranscript,
  inputRef,
  leafInputRef,
  onInputChange,
  onSubmit,
  onLeafSelected,
  onVoiceClick,
  onClose,
  className = "",
}: AgriSenseChatProps) {
  return (
    <section className={`flex min-h-0 flex-col border border-gray-200 bg-white dark:border-gray-800 dark:bg-gray-900 ${className}`}>
      <div className="flex items-center justify-between border-b border-gray-200 px-4 py-3 dark:border-gray-800">
        <div>
          <h2 className="text-sm font-semibold text-gray-900 dark:text-white">Ask AgriSense</h2>
          <p className="mt-0.5 text-xs text-gray-500 dark:text-gray-400">Type, talk, or send a leaf photo.</p>
        </div>
        {onClose && (
          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            className="flex h-9 w-9 items-center justify-center rounded-lg border border-gray-200 text-gray-500 hover:bg-gray-100 dark:border-gray-800 dark:text-gray-400 dark:hover:bg-white/[0.05]"
          >
            ✕
          </button>
        )}
      </div>

      <div className="custom-scrollbar flex-1 space-y-3 overflow-y-auto p-4">
        {messages.map((message, index) => (
          <div key={`${message.role}-${index}`} className={`flex flex-col ${message.role === "farmer" ? "items-end" : "items-start"}`}>
            <div
              className={`max-w-[92%] rounded-lg px-3 py-2 text-sm leading-6 ${
                message.role === "farmer"
                  ? "bg-brand-500 text-white"
                  : "bg-gray-100 text-gray-800 dark:bg-white/[0.06] dark:text-gray-100"
              }`}
            >
              {message.text}
            </div>
            {message.diagnosis && (
              <div className="mt-2 w-full rounded-lg border border-gray-200 bg-white p-3 dark:border-gray-800 dark:bg-white/[0.03]">
                <LeafResult result={message.diagnosis} />
              </div>
            )}
          </div>
        ))}
      </div>

      <form onSubmit={onSubmit} className="border-t border-gray-200 p-3 dark:border-gray-800">
        <div className="flex gap-2">
          <input
            ref={inputRef}
            value={input}
            onChange={(event) => onInputChange(event.target.value)}
            placeholder={language === "bn" ? "খামারের তথ্য লিখুন..." : language === "banglish" ? "Farm er details likhun..." : "Describe the farm..."}
            className="h-11 min-w-0 flex-1 rounded-lg border border-gray-200 bg-gray-50 px-3 text-sm text-gray-800 outline-none focus:border-brand-400 focus:ring-2 focus:ring-brand-500/10 dark:border-gray-800 dark:bg-white/[0.03] dark:text-gray-100"
          />
          <input
            ref={leafInputRef}
            type="file"
            accept="image/jpeg,image/png,image/webp"
            className="hidden"
            onChange={(event) => {
              const selected = event.target.files?.[0];
              event.target.value = "";
              if (selected) onLeafSelected(selected);
            }}
          />
          <button
            type="button"
            disabled={loading || voiceStatus !== "idle"}
            onClick={() => leafInputRef.current?.click()}
            aria-label="Diagnose a leaf photo"
            title="Diagnose a leaf photo"
            className="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg border border-gray-200 bg-gray-50 text-lg hover:bg-white disabled:opacity-60 dark:border-gray-800 dark:bg-white/[0.03]"
          >
            🍃
          </button>
          <button
            type="button"
            disabled={loading || voiceStatus === "transcribing"}
            onClick={onVoiceClick}
            aria-label={voiceStatus === "recording" ? "Stop recording" : "Record voice"}
            title={voiceStatus === "recording" ? "Stop recording" : "Record voice"}
            className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-lg border disabled:opacity-60 ${
              voiceStatus === "recording"
                ? "border-error-500 bg-error-50 text-error-600 dark:bg-error-500/10"
                : "border-gray-200 bg-gray-50 text-gray-700 hover:bg-white dark:border-gray-800 dark:bg-white/[0.03] dark:text-gray-100"
            }`}
          >
            {voiceStatus === "recording" ? <StopIcon width={18} height={18} /> : <MicIcon width={18} height={18} />}
          </button>
          <button
            type="submit"
            disabled={loading || voiceStatus === "recording" || voiceStatus === "transcribing"}
            aria-label="Send message"
            className="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg bg-brand-500 text-white hover:bg-brand-600 disabled:opacity-60"
          >
            <ArrowUpIcon width={18} height={18} />
          </button>
        </div>
        <div className="mt-2 min-h-5 text-xs text-gray-500 dark:text-gray-400">
          {voiceStatus === "recording" && "Recording voice... stop when done. Max 60 seconds."}
          {voiceStatus === "transcribing" && "Transcribing with OpenAI Whisper..."}
          {voiceStatus === "idle" && voiceTranscript && `Transcript ready: ${voiceTranscript}`}
        </div>
      </form>
    </section>
  );
}
