# Agent Intake Flow

Agent Intake is the lightweight conversational farm-profile collector used by AgriSense. It takes a farmer message, extracts durable farm facts, merges them into a session profile, checks which required fields are still missing, saves the profile and trace, then optionally writes the turn to mem0.

UI route: `/agent-intake`

Backend route: `POST /api/agent/intake`

Main agent id used in mem0: `agrisense-intake`

## What it collects

The intake loop tries to collect six planning-critical fields before the rest of the AgriSense planning pipeline should run:

1. Location
2. Farm size
3. Soil type
4. Water availability
5. Budget
6. Target season

When all six are present, the endpoint returns `intakeComplete: true` and a `nextStep` hint:

```json
{
  "name": "weather_and_crop_planning",
  "plannedTools": ["geocode_location", "get_weather", "query_knowledge_base", "rank_crops"]
}
```

## Where the code lives

| Layer | File | Responsibility |
|---|---|---|
| Frontend page | `frontend/src/pages/AgentIntake.tsx` | Renders the Agent Intake UI, handles demo turns, shows reply, missing fields, trace, and history. |
| Frontend API client | `frontend/src/api/agent.ts` | Sends `POST /api/agent/intake` with message/session/user data. |
| App route mount | `src/app.ts` | Mounts `agentIntakeRouter` at `/api/agent`. |
| HTTP route | `src/routes/agentIntake.ts` | Receives `/intake`, validates body lightly, calls `IntakeService.handleTurn`. |
| Main service | `src/agent/intakeService.ts` | Orchestrates load/create profile, language detection, extraction, merge, gap check, persistence, trace, reply, and mem0 write. |
| Extractor | `src/agent/extractIntakeProfile.ts` | Uses OpenAI structured extraction when configured; falls back to heuristic extraction. |
| Gap checker | `src/agent/requiredFieldGaps.ts` | Deterministically decides which required fields are still missing. |
| Store | `src/agent/intakeStore.ts` | Persists farmer profile, farm profile, agent session, and tool-call trace in Postgres. Tests can use an in-memory store. |
| Memory writer | `src/agent/conversationMemory.ts` | Writes the intake turn to mem0 when `MEM0_PERSISTENCE_ENABLED=true`. |
| Config | `src/config.ts` | Reads `DATABASE_URL`, `MEM0_API_URL`, `MEM0_API_KEY`, `MEM0_PERSISTENCE_ENABLED`, and `OPENAI_INTAKE_MODEL`. |

## Important behavior

- The trace event named `memory.search` is not a mem0 search in this endpoint. It represents loading or creating the current intake profile from the intake store.
- mem0 is used near the end through `mem0.memory.add`.
- If `MEM0_PERSISTENCE_ENABLED` is not `true`, the memory layer becomes a no-op and returns a skipped result.
- If `OPENAI_API_KEY` is missing or extraction fails, intake extraction falls back to deterministic heuristics.
- The model/extractor only extracts facts. The code decides whether the profile is complete.

## Code travel flow

```mermaid
flowchart TD
    A["User opens /agent-intake"] --> B["frontend/src/pages/AgentIntake.tsx"]
    B --> C["runAgentIntake() frontend/src/api/agent.ts"]
    C --> D["POST /api/agent/intake"]
    D --> E["src/app.ts mounts /api/agent"]
    E --> F["src/routes/agentIntake.ts router.post('/intake')"]
    F --> G["IntakeService.handleTurn()"]

    G --> H["loadOrCreate profile<br/>src/agent/intakeStore.ts"]
    H --> I["trace: memory.search<br/>existing session/profile lookup"]
    I --> J["detectInputLanguage()"]
    J --> K["extract_intake_profile<br/>src/agent/extractIntakeProfile.ts"]

    K --> L{"OpenAI available?"}
    L -->|yes| M["OpenAI structured extraction<br/>Responses API JSON schema"]
    L -->|no/error| N["HeuristicIntakeExtractor fallback"]
    M --> O["profile patch"]
    N --> O

    O --> P["mergeProfilePatch()<br/>src/agent/requiredFieldGaps.ts"]
    P --> Q["requiredFieldGaps()<br/>six required fields"]
    Q --> R["saveProfile()<br/>farmer_profiles, farm_profiles, agent_sessions"]
    R --> S["saveTrace()<br/>agent_tool_calls"]
    S --> T["Generate localized reply"]

    T --> U{"MEM0_PERSISTENCE_ENABLED=true?"}
    U -->|yes| V["Mem0ConversationMemory.rememberIntakeTurn()"]
    V --> W["mem0Client.add()<br/>userId + agentId agrisense-intake + runId sessionId"]
    U -->|no| X["NoopConversationMemory<br/>skipped memory write"]

    W --> Y["Return AgentIntakeResult"]
    X --> Y
    Y --> Z["Frontend shows reply, missing fields, profile, trace, nextStep"]
```

## Request shape

The frontend sends:

```ts
{
  message: string;
  sessionId?: string;
  farmerId?: string;
  farmId?: string;
  userId?: string;
  tenantId?: string;
  bdappsMobile?: string;
  preferredLanguage?: "en" | "bn" | "banglish";
}
```

The frontend also adds:

```ts
channel: "web"
```

## Response shape

The route returns:

```ts
{
  sessionId: string;
  farmerId: string;
  farmId: string;
  profile: IntakeProfile;
  missingFields: string[];
  intakeComplete: boolean;
  reply: string;
  trace: TraceEvent[];
  nextStep?: {
    name: "weather_and_crop_planning";
    plannedTools: string[];
  };
}
```

## Typical trace order

For a normal successful turn, the trace usually contains:

1. `memory.search`
2. `language.detect`
3. `extract_intake_profile`
4. `profile.merge`
5. `requiredFieldGaps`
6. `save_farm_profile`
7. `mem0.memory.add`

If OpenAI extraction fails, `extract_intake_profile` is recorded as an error event and the heuristic fallback patch is used.

## Example farmer turn

Input:

```text
I have 2 acres in Gazipur, sandy loam soil, rainfed, budget 45000, Aman season
```

Expected extracted profile facts:

```json
{
  "locationText": "Gazipur",
  "sizeAcres": 2,
  "soilType": "sandy loam",
  "waterAvailability": "rainfed",
  "budgetBdt": 45000,
  "targetSeason": "Aman"
}
```

If all six required fields are found, the agent should return a completion reply and expose the next planning tools.

