import { ConflictException } from '@nestjs/common';
import { AUTOFIX_AVAILABLE } from 'manifest-shared';

export function assertAutofixAvailable(): void {
  if (!AUTOFIX_AVAILABLE) throw new ConflictException('Autofix is temporarily disabled.');
}
