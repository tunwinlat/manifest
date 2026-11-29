import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Agent } from '../../entities/agent.entity';
import { AgentMessage } from '../../entities/agent-message.entity';
import { ManifestRequest } from '../../entities/request.entity';
import { AutofixService } from './autofix.service';
import { HEALING_CLIENT } from './healing-client';
import { LocalHealingClient } from './local-healing-client';

@Module({
  imports: [TypeOrmModule.forFeature([Agent, AgentMessage, ManifestRequest])],
  providers: [
    AutofixService,
    { provide: HEALING_CLIENT, useClass: LocalHealingClient },
  ],
  exports: [AutofixService],
})
export class AutofixModule {}
