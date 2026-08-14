# AgriSense factual-chat knowledge graph

`POST /api/agrisense/message` sends factual questions through a stateless LangGraph workflow. The crop-planning workflow remains unchanged.

```mermaid
flowchart LR
    Q[Farmer question] --> T[Tenant KB]
    T -->|grounded answer| A[Answer with local citation]
    T -->|missing or insufficient| G[Global / hub KB]
    G -->|grounded answer| B[Answer with global citation]
    G -->|missing or insufficient| W[OpenAI web search]
    W --> D{Every source is gov.bd?}
    D -->|yes and supported| C[Answer with government links]
    D -->|no / not found / API error| R[Contact nearby extension office or tenant]
```

## Isolation rules

- Tenant and global retrieval are separate searches. Results are never merged for this chat path.
- A hit must be verified or cross-checked and have similarity score `>= 0.3`.
- A relevant-looking vector hit still falls through if the grounded answer generator says the passage is insufficient.
- The web request has an explicit Bangladesh government domain allowlist. Returned URLs are validated again as `gov.bd` hosts before an answer is accepted.
- The graph has no checkpointer and runs before context/Mem0 outcome hydration. Previous outcome memories cannot steer a factual answer.

## Tenant selection

The service chooses the first available tenant in this order:

1. `tenantId` explicitly supplied by a trusted caller.
2. Tenant membership associated with the bearer-token user.
3. Tenant jurisdiction matching the farm profile district.
4. No local tenant; proceed directly to the global KB.

## Langfuse configuration

Create API keys in the existing Langfuse project's settings and put these values in the AgriSense `.env`:

```dotenv
LANGFUSE_PUBLIC_KEY=pk-lf-...
LANGFUSE_SECRET_KEY=sk-lf-...
LANGFUSE_BASE_URL=http://langfuse-web:3000
LANGFUSE_TRACING_ENVIRONMENT=development
```

The AgriSense app joins the external Docker network `langfuse_default`. Override its name with `LANGFUSE_DOCKER_NETWORK` if the Langfuse Compose project uses a different network.

Rebuild and restart only the backend:

```bash
docker compose up -d --build app
```

In Langfuse, filter traces by the `knowledge-graph` tag. Nodes appear as `tenant_retrieve`, `tenant_answer`, `global_retrieve`, `global_answer`, `government_web`, and `refuse`. The application's existing trace endpoint also records the same decisions with a `langgraph.` prefix.
