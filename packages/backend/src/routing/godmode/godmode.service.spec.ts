import { NotFoundException } from '@nestjs/common';
import { validate } from 'class-validator';
import { GodmodeService, normalizeGodmode } from './godmode.service';
import { GodmodeController, UpdateGodmodeDto } from './godmode.controller';

const model = (id: string, provider = 'openai', qualityScore = 5, extra = {}) => ({
  id,
  provider,
  qualityScore,
  authType: 'subscription',
  ...extra,
});

describe('GODMOD3 harness configuration and pool', () => {
  let service: GodmodeService;
  const agents = { findOne: jest.fn(), update: jest.fn() };
  const providers = { find: jest.fn() };
  const enabled = { find: jest.fn() };
  const discovery = { getModelsForAgent: jest.fn(), modelsForConnection: jest.fn() };
  const quota = { isQuotaExhausted: jest.fn() };

  beforeEach(() => {
    jest.resetAllMocks();
    agents.findOne.mockResolvedValue({ godmode: { enabled: true, mode: 'ultraplinian' } });
    providers.find.mockResolvedValue([
      { id: 'first', provider: 'openai', label: 'Work', cached_models: [model('gpt')] },
      {
        id: 'second',
        provider: 'anthropic',
        label: 'Personal',
        cached_models: [model('claude', 'anthropic')],
      },
      {
        id: 'disabled',
        provider: 'other',
        label: 'Hidden',
        cached_models: [model('hidden', 'other')],
      },
    ]);
    enabled.find.mockResolvedValue([
      { tenant_provider_id: 'first' },
      { tenant_provider_id: 'second' },
    ]);
    discovery.getModelsForAgent.mockResolvedValue([
      model('gpt'),
      model('gpt2'),
      model('claude', 'anthropic', 4),
      model('hidden', 'other'),
      model('api-only', 'openai', 10, { authType: 'api_key' }),
    ]);
    discovery.modelsForConnection.mockImplementation((connection) => connection.cached_models);
    quota.isQuotaExhausted.mockReturnValue(false);
    service = new GodmodeService(
      agents as never,
      providers as never,
      enabled as never,
      discovery as never,
      quota as never,
    );
  });

  it('defaults old harnesses to disabled and validates stored modes', () => {
    expect(normalizeGodmode(null)).toEqual({ enabled: false, mode: 'classic' });
    expect(normalizeGodmode({ enabled: 'true', mode: 'invalid' })).toEqual({
      enabled: false,
      mode: 'classic',
    });
  });

  it('uses only enabled subscriptions and pins the supporting connection', async () => {
    const plan = await service.plan('agent', 'tenant');
    expect(plan.routes).toEqual([
      { provider: 'openai', authType: 'subscription', model: 'gpt', keyLabel: 'Work' },
      { provider: 'anthropic', authType: 'subscription', model: 'claude', keyLabel: 'Personal' },
    ]);
    expect(discovery.getModelsForAgent).toHaveBeenCalledWith('tenant', 'agent');
    expect(providers.find).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { tenant_id: 'tenant', is_active: true, auth_type: 'subscription' },
      }),
    );
    expect(agents.findOne).toHaveBeenCalledWith(
      expect.objectContaining({
        where: expect.objectContaining({ id: 'agent', tenant_id: 'tenant' }),
      }),
    );
  });

  it('skips exhausted connections and reacts to additions without saving manual tiers', async () => {
    quota.isQuotaExhausted.mockImplementation((id) => id === 'first');
    expect((await service.plan('agent', 'tenant')).routes.map((r) => r.provider)).toEqual([
      'anthropic',
    ]);
    enabled.find.mockResolvedValue([{ tenant_provider_id: 'disabled' }]);
    expect((await service.plan('agent', 'tenant')).routes.map((r) => r.model)).toEqual(['hidden']);
    expect(agents.update).not.toHaveBeenCalled();
  });

  it('does not discover models while disabled', async () => {
    agents.findOne.mockResolvedValue({ godmode: null });
    expect((await service.plan('agent', 'tenant')).routes).toEqual([]);
    expect(discovery.getModelsForAgent).not.toHaveBeenCalled();
  });

  it('selects another key when only that connection supports a model', async () => {
    providers.find.mockResolvedValue([
      { id: 'first', provider: 'openai', label: 'Basic', cached_models: [model('basic')] },
      { id: 'second', provider: 'openai', label: 'Pro', cached_models: [model('gpt')] },
    ]);
    expect((await service.plan('agent', 'tenant')).routes).toEqual([
      { provider: 'openai', authType: 'subscription', model: 'gpt', keyLabel: 'Pro' },
    ]);
  });

  it('filters known tool and image incompatibilities', async () => {
    discovery.getModelsForAgent.mockResolvedValue([
      model('gpt', 'openai', 5, { capabilities: ['text'], inputModalities: ['text'] }),
    ]);
    expect((await service.plan('agent', 'tenant', { tools: [{}] })).routes).toEqual([]);
    expect(
      (await service.plan('agent', 'tenant', { messages: [{ content: [{ type: 'image_url' }] }] }))
        .routes,
    ).toEqual([]);
  });

  it('caps and diversifies the pool deterministically', async () => {
    agents.findOne.mockResolvedValue({ godmode: { enabled: true, mode: 'classic' } });
    const models = Array.from({ length: 20 }, (_, i) => model(`gpt${i}`, 'openai', 20 - i));
    models.push(model('claude', 'anthropic', 1));
    discovery.getModelsForAgent.mockResolvedValue(models);
    discovery.modelsForConnection.mockReturnValue(models);
    const plan = await service.plan('agent', 'tenant');
    expect(plan.routes).toHaveLength(5);
    expect(plan.routes[1].provider).toBe('anthropic');
  });

  it('rejects invalid API configuration', async () => {
    const dto = Object.assign(new UpdateGodmodeDto(), { enabled: 'true', mode: 'unknown' });
    expect((await validate(dto)).map((error) => error.property).sort()).toEqual([
      'enabled',
      'mode',
    ]);
  });

  it('resolves tenant ownership before any mutation', async () => {
    const resolve = {
      resolve: jest.fn().mockRejectedValue(new NotFoundException()),
      invalidate: jest.fn(),
    };
    const controller = new GodmodeController(resolve as never, service);
    await expect(
      controller.put(
        { tenantId: 'foreign', userId: 'user' },
        { agentName: 'demo' },
        { enabled: true, mode: 'classic' },
      ),
    ).rejects.toThrow(NotFoundException);
    expect(agents.update).not.toHaveBeenCalled();
  });
});
