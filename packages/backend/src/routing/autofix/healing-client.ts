import type { HealRequest, HealResponse } from './healing.types';
import type { AgentPlatform } from 'manifest-shared';

/** Harness metadata for repair decisions. */
export interface HealingRequestContext {
  harness: AgentPlatform;
}

/** Local repair contract shared by the routing and retry paths. */
export interface HealingClient {
  /** Submit a failed request + provider error; get a heal decision back. */
  heal(input: HealRequest, context: HealingRequestContext): Promise<HealResponse>;
}

/** DI token for the active HealingClient implementation. */
export const HEALING_CLIENT = Symbol('HEALING_CLIENT');
