import OpenAI from "openai";
import { config } from "../config.js";
import type { SupportedLanguage } from "../language/localization.js";

const REFUSAL_TOKEN = "<<NO_ANSWER>>";

export interface GovernmentWebSource {
  title: string;
  url: string;
}

export interface GovernmentWebResult {
  answer: string;
  sources: GovernmentWebSource[];
}

export interface GovernmentWebSearcher {
  search(input: { question: string; language?: SupportedLanguage }): Promise<GovernmentWebResult | null>;
}

/** Defense in depth: even a configured allowlist entry must be a Bangladesh government host. */
export function isBangladeshGovernmentUrl(value: string): boolean {
  try {
    const hostname = new URL(value).hostname.toLowerCase().replace(/\.$/, "");
    return hostname === "gov.bd" || hostname.endsWith(".gov.bd");
  } catch {
    return false;
  }
}

function isBangladeshGovernmentDomain(value: string): boolean {
  const hostname = value.toLowerCase().replace(/^https?:\/\//, "").split("/")[0].replace(/\.$/, "");
  return hostname === "gov.bd" || hostname.endsWith(".gov.bd");
}

type WebOutputItem = {
  type?: string;
  action?: {
    type?: string;
    url?: string | null;
    sources?: Array<{ url?: string }>;
  };
  content?: Array<{
    type?: string;
    text?: string;
    annotations?: Array<{ type?: string; url?: string; title?: string }>;
  }>;
};

/**
 * OpenAI Responses web search, hard-limited at request time and validated again
 * after retrieval so non-government sources can never reach the farmer.
 */
export class OpenAiGovernmentWebSearcher implements GovernmentWebSearcher {
  private readonly client?: OpenAI;
  private readonly allowedDomains: string[];

  constructor(
    apiKey = config.openaiApiKey,
    private readonly model = config.governmentWebSearchModel,
    allowedDomains = config.governmentWebAllowedDomains,
  ) {
    this.client = apiKey ? new OpenAI({ apiKey }) : undefined;
    this.allowedDomains = [...new Set(allowedDomains.filter(isBangladeshGovernmentDomain))];
  }

  async search(input: { question: string; language?: SupportedLanguage }): Promise<GovernmentWebResult | null> {
    if (!this.client || this.allowedDomains.length === 0) return null;
    const language = input.language === "bn" ? "Bengali" : "English";

    try {
      const response = await this.client.responses.create({
        model: this.model,
        instructions: `You answer agricultural questions for farmers in Bangladesh.
Search the web and answer ONLY when the answer is directly supported by a Bangladesh government website from the configured allowlist.
If the sources do not clearly answer the question, return exactly ${REFUSAL_TOKEN}.
Keep the answer to 1-3 short sentences in ${language}. Do not invent facts, numbers, dates, or crop names.`,
        input: input.question,
        tools: [{
          type: "web_search",
          filters: { allowed_domains: this.allowedDomains },
          search_context_size: "low",
          user_location: { type: "approximate", country: "BD", timezone: "Asia/Dhaka" },
        }],
        tool_choice: "required",
        include: ["web_search_call.action.sources"],
        store: false,
      });

      const items = response.output as WebOutputItem[];
      const citedSources = items
        .filter((item) => item.type === "message")
        .flatMap((item) => item.content ?? [])
        .flatMap((content) => content.annotations ?? [])
        .filter((annotation) => annotation.type === "url_citation" && typeof annotation.url === "string")
        .map((annotation) => ({ title: annotation.title?.trim() || "Bangladesh government source", url: annotation.url! }));
      const searchedUrls = items
        .filter((item) => item.type === "web_search_call")
        .flatMap((item) => [
          ...(item.action?.sources ?? []).flatMap((source) => source.url ? [source.url] : []),
          ...(item.action?.url ? [item.action.url] : []),
        ]);
      const allUrls = [...new Set([...searchedUrls, ...citedSources.map((source) => source.url)])];

      // Reject the whole result if the provider returned even one non-gov.bd URL.
      if (allUrls.length === 0 || allUrls.some((url) => !isBangladeshGovernmentUrl(url))) return null;

      const answer = response.output_text.trim();
      if (!answer || answer.includes(REFUSAL_TOKEN)) return null;

      const sources = citedSources.length
        ? citedSources
        : allUrls.map((url) => ({ title: "Bangladesh government source", url }));
      return {
        answer,
        sources: [...new Map(sources.map((source) => [source.url, source])).values()],
      };
    } catch {
      return null;
    }
  }
}

export const governmentWebSearcher = new OpenAiGovernmentWebSearcher();
