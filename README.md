# Manifest LLM Gateway

Manifest runs a dashboard and an OpenAI-compatible gateway on your infrastructure. Each **harness** has its own API key and routing rules. Connect provider accounts, subscriptions or local models, select a default model and configure fallbacks. The dashboard shows each request, its provider attempts, token usage and estimated cost.

This repository is maintained independently at [tunwinlat/manifest](https://github.com/tunwinlat/manifest). Autofix runs inside the gateway. It currently retries the known `max_tokens` → `max_output_tokens` rename when a provider rejects that parameter. Other errors follow normal fallback handling. The server and CLI do not send installation or command-usage reports.

## Quick start

For a fresh installation with Docker Compose, build the gateway from this checkout. The following commands create a new configuration and bind the dashboard to loopback.

```bash
git clone https://github.com/tunwinlat/manifest.git
cd manifest
docker build -f docker/Dockerfile -t manifest-local:source .
cd docker
(umask 077; set -C; {
  printf 'MANIFEST_IMAGE=manifest-local\nMANIFEST_VERSION=source\n'
  printf 'BETTER_AUTH_SECRET=%s\n' "$(openssl rand -hex 32)"
  printf 'MANIFEST_ENCRYPTION_KEY=%s\n' "$(openssl rand -hex 32)"
} > .env) && docker compose up -d
```

Open [the dashboard](http://localhost:2099) and create the first administrator. Administrators manage additional users and public sign-up under **Administration → Users**. For existing installations, keep the original environment file, encryption keys, PostgreSQL volume and recording storage when upgrading. The [Docker guide](docker/DOCKER_README.md) covers persistence, LAN access and upgrades. Set `BETTER_AUTH_URL` to your public origin when deploying behind a reverse proxy.

## Clients

Create a harness, connect a provider and select its default route. Set your OpenAI-compatible client's base URL to your gateway origin followed by `/v1`. Use the harness key as the API key and `auto` as the model to apply its routing rules.

- [CLI source and installation](packages/cli/README.md). Use `mnfst login --url https://your-gateway.example` for a remote instance.
- **MCP**. The dashboard's MCP integration gives the endpoint for your instance. Its path is `/api/v1/mcp` when enabled.
- [n8n integration source](integrations/n8n-nodes-manifest). Set the credential base URL to the address reachable from n8n.

## External connections

Provider requests go to the providers you connect. The parameter and free-model catalogs ship with the app and work offline. Refreshing either from an operator-supplied copy requires `MODELPARAMS_API_URL` and `FREE_MODELS_CATALOG_URL`, respectively. Gemini Free requires an operator-managed LiteLLM endpoint in `CREDITS_BASE_URL`. Automatic key provisioning also requires `CREDITS_MASTER_KEY`. Existing connections that used the old managed service need a key valid on the replacement gateway or another provider route.

Set `MANIFEST_PRIVACY_MODE=true` to skip optional public model and pricing refreshes and GitHub lookups. Email, social login and Sentry use operator-supplied settings. Configure a verified sender with `EMAIL_FROM` before enabling email.

## Development and releases

See [the development guide](CONTRIBUTING.md), [configuration examples](docker/.env.example), [gateway error codes](docs/errors.md) and [request terminology](docs/glossary.md). The Docker workflow can publish `ghcr.io/tunwinlat/manifest` with an exact version and an optional `latest` tag. Building from source works before an image has been published.

[MIT license](LICENSE)
