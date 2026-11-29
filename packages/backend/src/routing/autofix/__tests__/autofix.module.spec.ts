import { ConfigModule } from '@nestjs/config';
import { Test } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';
import { Agent } from '../../../entities/agent.entity';
import { AgentMessage } from '../../../entities/agent-message.entity';
import { ManifestRequest } from '../../../entities/request.entity';
import { AutofixModule } from '../autofix.module';
import { HEALING_CLIENT } from '../healing-client';
import { LocalHealingClient } from '../local-healing-client';

it('uses the in-process healer', async () => {
  const moduleRef = await Test.createTestingModule({
    imports: [ConfigModule.forRoot({ isGlobal: true, ignoreEnvFile: true }), AutofixModule],
  })
    .overrideProvider(getRepositoryToken(Agent)).useValue({})
    .overrideProvider(getRepositoryToken(AgentMessage)).useValue({})
    .overrideProvider(getRepositoryToken(ManifestRequest)).useValue({})
    .compile();
  try {
    expect(moduleRef.get(HEALING_CLIENT)).toBeInstanceOf(LocalHealingClient);
  } finally {
    await moduleRef.close();
  }
});
