# Gateway error codes

## M001

Missing Authorization header. Send the harness key in the `Authorization: Bearer <key>` header.

## M002

Empty Bearer token. Check that the variable supplying the harness key has a value.

## M003

Invalid key format. Copy the `mnfst_` key from the harness in your dashboard.

## M004

Key expired. Generate a replacement key and update the client.

## M005

Key not recognized. Check that the client uses the current key for this instance.

## M100

Provider API key missing. Open the provider connection in the dashboard and add its credentials.

## M101

No model to route to. Choose a default model in the routing settings for this harness.

## M102

Provider subscription credentials unusable. Reconnect the provider subscription and retry.

## M200

Usage limit exceeded. Check the metric, threshold and period reported in the response against the harness limit.

## M201

Per-user rate limit exceeded. Reduce the request rate and retry after a short delay.

## M202

Per-IP rate limit exceeded. Reduce the request rate from this address and retry after a short delay.

## M203

Concurrency limit exceeded. Let an in-flight request finish before starting another.

## M204

Monthly request limit reached. Check the monthly allowance and reset date for the account.

## M205

Content blocked by guardrail. Review the content and the guardrail configured for this harness.

## M300

Missing messages array. Include a `messages` array in the chat completions request body.

## M302

Model not available. Call `GET /v1/models` with the same harness key and use a listed model ID.

## M303

Local provider unavailable on Manifest Cloud. Use self-hosted mode for built-in local providers.

## M500

Internal server error. Retry once. If the error persists, check the server logs at the time of the request.
