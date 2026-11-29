import type { ProviderWireFormat, ProxyApiMode } from '../proxy/proxy-types';
import type { AuthType } from 'manifest-shared';

export interface RepairProviderError {
  message: string;
  type?: string | null;
  param?: string | null;
  code?: string | null;
}

export interface RepairProviderResponse {
  statusCode: number;
  error: RepairProviderError;
}

export interface RepairProviderExchange {
  format: ProviderWireFormat;
  url?: string;
  request: {
    body: Record<string, unknown>;
    redactedFields?: string[];
  };
  response: {
    statusCode: number;
    body: unknown;
  };
}

export interface HealRequest {
  traceId: string;
  tenantId: string;
  provider: string;
  model?: string;
  authType: AuthType;
  api: ProxyApiMode;
  url?: string;
  request: Record<string, unknown>;
  response: RepairProviderResponse;
  providerExchange?: RepairProviderExchange;
  responseTimeMs?: number;
  responseSizeBytes?: number;
}

export const HEAL_STATUSES = ['patched', 'unverified', 'resolving', 'no_patch'] as const;
export type RepairHealStatus = (typeof HEAL_STATUSES)[number];

export interface RepairOperation {
  type: string;
  from?: string;
  to?: string;
}

export interface RepairExplanation {
  summary: string;
  operations: Array<{ type: string; detail: string }>;
  source: 'deterministic' | 'agent' | 'operator';
}

export interface HealResponse {
  status: RepairHealStatus;
  issueId: string;
  patchId?: string | null;
  healAttemptId?: string | null;
  operations?: RepairOperation[] | null;
  explanation?: RepairExplanation | null;
  healedBody?: Record<string, unknown> | null;
  retryAfterMs?: number | null;
}

export interface HealOutcome {
  retryStatusCode: number;
  error?: RepairProviderError;
}

export const ISSUE_STATUSES = [
  'resolving',
  'unverified',
  'verified',
  'ineffective',
  'no_fix_found',
] as const;
export type RepairIssueStatus = (typeof ISSUE_STATUSES)[number];

export const OUTCOME_STATUSES = ['succeeded', 'failed', 'expired'] as const;
export type OutcomeStatus = (typeof OUTCOME_STATUSES)[number];

export interface ConfirmResponse {
  healAttemptId: string;
  status: OutcomeStatus;
  issueStatus: string;
}
