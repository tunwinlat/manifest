import { Injectable, Logger } from '@nestjs/common';
import { v4 as uuid } from 'uuid';
import type { HealingClient, HealingRequestContext } from './healing-client';
import type { ConfirmResponse, HealOutcome, HealRequest, HealResponse } from './healing.types';

/** Provider-reported parameter renames that can be retried locally. */
export const PARAMETER_RENAMES: Record<string, string> = {
  max_tokens: 'max_output_tokens',
};

@Injectable()
export class LocalHealingClient implements HealingClient {
  private readonly logger = new Logger(LocalHealingClient.name);

  heal(input: HealRequest, _context: HealingRequestContext): Promise<HealResponse> {
    const issueId = uuid();
    const { code, param } = input.response.error;
    // `param` comes from an untrusted provider error. Use own-property checks so a
    // prototype name (`toString`, `constructor`, …) can't resolve to an inherited
    // member of the catalog or the request and trigger a bogus rename.
    const rename =
      param && Object.hasOwn(PARAMETER_RENAMES, param) ? PARAMETER_RENAMES[param] : undefined;

    if (code === 'unknown_parameter' && param && rename && Object.hasOwn(input.request, param)) {
      const healedBody: Record<string, unknown> = { ...input.request };
      healedBody[rename] = healedBody[param];
      delete healedBody[param];
      this.logger.debug(`local heal: rename_param ${param} -> ${rename}`);
      // Each new repair is unverified until its retry completes.
      return Promise.resolve({
        status: 'unverified',
        issueId,
        patchId: uuid(),
        healAttemptId: uuid(),
        operations: [{ type: 'rename_param', from: param, to: rename }],
        healedBody,
      });
    }

    return Promise.resolve({ status: 'no_patch', issueId });
  }

  reportOutcome(
    healAttemptId: string,
    outcome: HealOutcome,
    _context: HealingRequestContext,
  ): Promise<ConfirmResponse | null> {
    const succeeded = outcome.retryStatusCode < 400;
    return Promise.resolve({
      healAttemptId,
      status: succeeded ? 'succeeded' : 'failed',
      issueStatus: 'unverified',
    });
  }
}
