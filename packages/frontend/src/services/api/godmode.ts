import type { GodmodeConfig, ModelRoute } from 'manifest-shared';
import { fetchJson, fetchMutate } from './core.js';

export interface GodmodePlan {
  config: GodmodeConfig;
  routes: ModelRoute[];
}

export function getGodmode(agentName: string): Promise<GodmodePlan> {
  return fetchJson(`/agents/${encodeURIComponent(agentName)}/godmode`, undefined, { cache: false });
}

export function updateGodmode(agentName: string, config: GodmodeConfig): Promise<GodmodePlan> {
  return fetchMutate(`/agents/${encodeURIComponent(agentName)}/godmode`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(config),
  });
}
