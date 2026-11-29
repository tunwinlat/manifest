import type { ConfirmResponse, HealOutcome, HealRequest, HealResponse } from './healing.types';
import type { AgentPlatform } from 'manifest-shared';

/** Harness metadata for repair decisions. */
export interface HealingRequestContext {
  harness: AgentPlatform;
}

/** Local repair contract shared by the routing and retry paths. */
export interface HealingClient {
  /** Submit a failed request + provider error; get a heal decision back. */
  heal(input: HealRequest, context: HealingRequestContext): Promise<HealResponse>;
  /** Record the result of retrying a repaired request. */
  reportOutcome(
    healAttemptId: string,
    outcome: HealOutcome,
    context: HealingRequestContext,
  ): Promise<ConfirmResponse | null>;
}

/** DI token for the active HealingClient implementation. */
export const HEALING_CLIENT = Symbol('HEALING_CLIENT');
