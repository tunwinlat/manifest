# Running Manifest with Docker

Use the [source build instructions](../README.md#quick-start) for a fresh checkout. Set deployment options in the Compose .env file. Use a verified sender in EMAIL_FROM when enabling email.

### Custom port

**Compose installs — set `PORT` in `.env`, and nothing else:**

```env
PORT=8080
```

The compose file reads `${PORT:-2099}` for both the published host port and
the backend's internal listener, and `BETTER_AUTH_URL` defaults to
`http://localhost:${PORT:-2099}`, so one line covers all three. No YAML edit.
The install script does this for you with `--port 8080`.

**`docker run` installs** have no `.env`, so pass the mapping and the URL
explicitly. Here the container keeps listening on 2099 and Docker remaps it:

```bash
docker run -d \
  -p 8080:2099 \
  -e BETTER_AUTH_URL=http://localhost:8080 \
  ...
```

`BETTER_AUTH_URL` must match the URL you type in the browser — host and port
both. A mismatch fails the login with "Invalid origin".

### Exposing on the LAN

By default the compose file binds port `2099` to `127.0.0.1` only. The dashboard is reachable from the host but not from other machines on the network. To expose it on the LAN:

1. In `.env`, set `HOST_BIND_ADDRESS=0.0.0.0`. Editing `docker-compose.yml` by hand does not survive an upgrade; `.env` does.
2. In `.env`, set `BETTER_AUTH_URL` to the host you'll reach the dashboard on, e.g. `http://192.168.1.20:2099` or `https://manifest.mydomain.com`. This MUST match the URL in the browser or Better Auth will reject the login with "Invalid origin".
3. `docker compose up -d` to apply.

If you see "Invalid origin" on the login page, `BETTER_AUTH_URL` doesn't match the URL you're accessing the dashboard on. The host matters as much as the port.

If the dashboard loads as a **blank page on a LAN IP on an older image**, pull the latest image (`docker compose pull && docker compose up -d`). Older builds emitted an `upgrade-insecure-requests` CSP directive that made browsers rewrite `/assets/*.js` to HTTPS on private-IP hosts (10.x / 172.16-31.x / 192.168.x), which the server doesn't serve — the JS bundle failed to load and the page never mounted. This directive has been removed.

## Upgrading

Back up PostgreSQL, request recordings and your environment file. Keep the existing secrets and volume names. For a source-built image, check out the desired revision, rebuild with the same local tag and run Docker Compose from the same installation directory. For a published image, set MANIFEST_IMAGE and MANIFEST_VERSION to the desired repository and tag before running `docker compose pull && docker compose up -d`.

## Backup & persistence

PostgreSQL state lives in the `manifest_pgdata` named volume mounted at `/var/lib/postgresql/data` in the `postgres` service. The Compose install also stores local request recordings in the `manifest_request_recordings` volume mounted at `/data/request-recordings`; those recordings are not included in a PostgreSQL dump. For ephemeral hosts or multiple instances, configure durable S3-compatible storage instead.

**Back up** (from the host, with the stack running):

```bash
docker compose exec -T postgres pg_dump -U manifest manifest > manifest-backup-$(date +%F).sql
```

**Restore** into a fresh stack:

```bash
docker compose up -d postgres
cat manifest-backup-2026-04-12.sql | docker compose exec -T postgres psql -U manifest manifest
docker compose up -d
```

To list / remove the volume manually:

```bash
docker volume ls | grep -E 'mnfst_(pgdata|recordings)'
docker compose down -v    # ⚠  destroys all data
```

## Connecting local LLM servers

The self-hosted Manifest container can reach any OpenAI-compatible server running on your host via `host.docker.internal:<port>`. This works on Docker Desktop (macOS/Windows) out of the box, and on Linux with Docker Engine 20.10 or later.

Because the container detects self-hosted mode automatically (via `/.dockerenv`), it lets you add custom providers with `http://` and private/loopback URLs — cloud-metadata endpoints (169.254.169.254, etc.) stay blocked.

### Ollama (built-in tile)

1. Install Ollama from [ollama.com](https://ollama.com) and pull a model:

```bash
ollama pull llama3.1:8b
```

2. In the dashboard, go to Providers → API Keys → click the **Ollama** tile.
3. Manifest reaches Ollama at `http://host.docker.internal:11434` and syncs the available models.

### LM Studio

1. Install LM Studio from https://lmstudio.ai, load at least one chat model, and start the local server. **Bind to `0.0.0.0`** so the Manifest container can reach it:
   - GUI: Developer tab → enable "Serve on Local Network" (LM Studio persists this across restarts).
   - CLI: `lms server start --bind 0.0.0.0 --port 1234 --cors`
2. Providers → API Keys → click the **LM Studio** tile.
3. Manifest probes `http://host.docker.internal:1234/v1`, discovers your loaded models, and connects them in one click.

### llama.cpp

1. Build `llama-server` from the [ggml-org/llama.cpp](https://github.com/ggml-org/llama.cpp) repo (or grab a release binary), then start it with a GGUF model bound to `0.0.0.0` so the Manifest container can reach it:

   ```bash
   ./llama-server -m models/llama-3.1-8b-instruct.Q4_K_M.gguf --host 0.0.0.0 --port 8080
   ```

   `llama-server` only listens on `0.0.0.0` if you pass `--host 0.0.0.0`; the default bind isn't reachable from Docker.

2. Providers → API Keys → click the **llama.cpp** tile.
3. Manifest probes `http://host.docker.internal:8080/v1`, lists the model your server loaded, and connects it in one click. Pre-b3800 builds that don't expose `/v1/models` get a hint to upgrade or fall back to **Add custom provider**.

### Any other OpenAI-compatible server

For vLLM, text-generation-webui, TogetherAI proxies, Azure OpenAI gateways, or anything else that speaks OpenAI's HTTP API:

1. Start your server on the host bound to `0.0.0.0`.
2. Providers → API Keys → **Add custom provider** → type the URL (e.g. `http://host.docker.internal:8000/v1`).
3. Click **Fetch models** to auto-populate the model list from the server's `/v1/models` endpoint.

### Running Ollama on another machine

If Ollama runs on a different host on your LAN, set `OLLAMA_HOST` in `.env` to the full URL (e.g. `http://192.168.1.20:11434`) and restart the stack. Private IPs are allowed in the self-hosted version.

### Podman / rootless containers

Podman doesn't ship `/.dockerenv` or `host.docker.internal`. Manifest still
auto-detects Podman via `/run/.containerenv` and treats the install as
self-hosted, but the canonical hostname for reaching the host from inside
a Podman container is `host.containers.internal` (Podman 4+ exposes this
by default; older versions need `--add-host=host.containers.internal:host-gateway`).
If you run Manifest as one Podman service and your LLM server (llama.cpp,
Ollama, etc.) as another, point Manifest at the service name on the shared
network — e.g. `http://llamacpp:8080/v1` — and **Add custom provider** will
accept it as long as `MANIFEST_MODE=selfhosted` (the bundled compose file
sets this automatically).

## Configuration

See [.env.example](.env.example) and [docker-compose.yml](docker-compose.yml) for settings and defaults.
