# GODMOD3 harness routing

In a harness’s Settings tab, enable GODMOD3 and choose a mode:

| Mode | Behavior | Maximum calls |
| --- | --- | --- |
| Classic | Return the first usable completion; cancel the remaining calls. | 5 |
| ULTRAPLINIAN | Rank buffered completions using a structural heuristic (length, structure, truncation, and tool calls). This does not verify factual correctness. | 12 |
| Consortium | Collect responses and ask the strongest selected model to synthesize them. If synthesis fails, return the best collected response. | 5 + 1 synthesis |

This is a native Manifest adaptation of the multi-model modes described by [G0DM0D3](https://github.com/elder-plinius/G0DM0D3). It uses Manifest’s subscription discovery, credentials, adapters, request limits, content guardrails, and attempt logging. No upstream code, hosted service, telemetry, prompt obfuscation, or system-prompt replacement is used.

The pool includes only active subscriptions enabled for this harness, within its tenant. Models are deduplicated per provider, ordered by quality, and selected across providers before taking more models from the same provider. Known exhausted connections are skipped. A smaller pool works, including a single model. With no available subscription model, the request follows Manifest’s existing no-provider response. GODMOD3 never switches to a paid API-key connection.

The pool is resolved for each request and follows normal model-discovery cache invalidation when connections change. It is an overlay: manual tiers, header rules, specificity, and caller model names are superseded while GODMOD3 is enabled, and resume when it is disabled. Existing routing configurations are retained. Normal sequential fallback and Autofix are not applied to ensemble candidates; other candidates provide resilience.

Consortium never combines tool calls. When tools are supplied or any candidate proposes tool calls, it returns the highest-ranked candidate intact. Streaming clients receive the selected completion as standard SSE after buffering; they do not see speculative candidate output. All provider calls consume the relevant subscription quota.

Each provider call has a separate Attempt under one logical Request. Successful unselected candidates are recorded as successes; cancelled races are recorded as cancellations. Only the selected response sets the Request outcome. For parallel routing, evaluation order cannot identify the selected response: it may come from an earlier Attempt.

Configuration API (tenant authenticated):

```http
GET /api/v1/agents/:agentName/godmode
PUT /api/v1/agents/:agentName/godmode
Content-Type: application/json

{"enabled":true,"mode":"classic"}
```

Both endpoints return `{ config, routes }`; routes contain model/provider/connection labels, never credentials. Valid modes are `classic`, `ultraplinian`, and `consortium`. The feature is disabled by default. Apply the `AddGodmode1803200000000` database migration before running the updated backend.
