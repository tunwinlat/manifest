# n8n-nodes-manifest

Use [Manifest](https://github.com/tunwinlat/manifest) from n8n workflows. Manifest routes requests through the right AI model behind one OpenAI-compatible API.

This package ships two nodes:

## Manifest Chat Model (recommended)

A language-model sub-node built on [`@n8n/ai-node-sdk`](https://github.com/n8n-io/n8n/tree/master/packages/%40n8n/ai-node-sdk). Connect it to the **AI Agent** or **Basic LLM Chain** node exactly like the OpenAI Chat Model node — Manifest sits between your agent and the providers and routes each request to the cheapest capable model.

- Model list is loaded from your Manifest instance; the default `auto` lets Manifest route every request.
- Supports streaming, tool calling, and (optionally) the OpenAI Responses API.
- Requires an n8n version that ships `@n8n/ai-node-sdk` (2026 releases).

## Manifest (action node)

A regular node for calling Manifest directly from a workflow, without an AI Agent:

- List models from `GET /v1/models`
- Create chat completions with `POST /v1/chat/completions`
- Create Responses API calls with `POST /v1/responses`

### Response output

The action node handles both response formats returned by Manifest:

- Buffered responses are returned as the API's JSON object.
- Streamed responses are returned as parsed server-sent events after the stream completes:

```json
{
  "responseMode": "stream",
  "events": [
    {
      "event": "message",
      "data": { "choices": [{ "delta": { "content": "Hello" } }] }
    },
    { "event": "message", "data": "[DONE]" }
  ]
}
```

The action node waits for a streamed response to finish before passing its parsed events to the next workflow node. Do not set `stream` in **Additional Body**; the node ignores that field so response behavior remains consistent with the route configured in Manifest.

## Credentials

Create a **Manifest API** credential with:

- **Base URL**: the URL reachable from n8n (use `http://localhost:2099` only when both processes share the same host network).
- **API Key**: an agent API key from Manifest.

The credential sends requests with:

```text
Authorization: Bearer <your Manifest API key>
User-Agent: n8n-nodes-manifest
X-Title: n8n
HTTP-Referer: https://n8n.io
```

Manifest uses those headers to attribute usage to this node on request details.

## Build from this checkout

```bash
cd integrations/n8n-nodes-manifest
npm ci
npm run build
npm pack
```

Install the resulting archive in the custom nodes directory of your self-hosted n8n instance and restart n8n.
