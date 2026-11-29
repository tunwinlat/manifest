import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { IsNull, Repository } from 'typeorm';
import {
  GODMODE_MODES,
  GODMODE_MODELS_LIMIT,
  type GodmodeConfig,
  type ModelRoute,
} from 'manifest-shared';
import { Agent } from '../../entities/agent.entity';
import { TenantProvider } from '../../entities/tenant-provider.entity';
import { AgentEnabledProvider } from '../../entities/agent-enabled-provider.entity';
import { ModelDiscoveryService } from '../../model-discovery/model-discovery.service';
import type { DiscoveredModel } from '../../model-discovery/model-fetcher';
import { SubscriptionQuotaService } from '../subscription-quota.service';

export interface GodmodePlan {
  config: GodmodeConfig;
  routes: ModelRoute[];
}

export function normalizeGodmode(value: unknown): GodmodeConfig {
  const config = value as Partial<GodmodeConfig> | null;
  return {
    enabled: config?.enabled === true,
    mode: GODMODE_MODES.includes(config?.mode as GodmodeConfig['mode']) ? config!.mode! : 'classic',
  };
}

/** Pick distinct models across providers before adding a second model from a provider. */
export function diversifyModels(models: DiscoveredModel[]): DiscoveredModel[] {
  const groups = new Map<string, DiscoveredModel[]>();
  const sorted = [...models].sort(
    (a, b) => b.qualityScore - a.qualityScore || a.id.localeCompare(b.id),
  );
  for (const model of sorted) {
    const group = groups.get(model.provider) ?? [];
    if (!group.some((m) => m.id === model.id)) group.push(model);
    groups.set(model.provider, group);
  }
  const result: DiscoveredModel[] = [];
  for (let i = 0; result.length < sorted.length; i++) {
    const round = [...groups.values()].flatMap((group) => (group[i] ? [group[i]] : []));
    if (round.length === 0) break;
    result.push(...round);
  }
  return result;
}

@Injectable()
export class GodmodeService {
  constructor(
    @InjectRepository(Agent) private readonly agents: Repository<Agent>,
    @InjectRepository(TenantProvider) private readonly providers: Repository<TenantProvider>,
    @InjectRepository(AgentEnabledProvider)
    private readonly enabled: Repository<AgentEnabledProvider>,
    private readonly discovery: ModelDiscoveryService,
    private readonly quota: SubscriptionQuotaService,
  ) {}

  async configForAgent(agentId: string, tenantId: string): Promise<GodmodeConfig> {
    const agent = await this.agents.findOne({
      where: { id: agentId, tenant_id: tenantId, deleted_at: IsNull() },
      select: { id: true, godmode: true },
    });
    return normalizeGodmode(agent?.godmode);
  }

  async update(agentId: string, tenantId: string, config: GodmodeConfig): Promise<void> {
    await this.agents.update(
      { id: agentId, tenant_id: tenantId, deleted_at: IsNull() },
      {
        godmode: config,
        updated_at: new Date().toISOString(),
      },
    );
  }

  async plan(
    agentId: string,
    tenantId: string,
    body?: Record<string, unknown>,
    knownConfig?: GodmodeConfig,
  ): Promise<GodmodePlan> {
    const config = knownConfig ?? (await this.configForAgent(agentId, tenantId));
    if (!config.enabled) return { config, routes: [] };
    const [models, connections, access] = await Promise.all([
      this.discovery.getModelsForAgent(tenantId, agentId),
      this.providers.find({
        where: { tenant_id: tenantId, is_active: true, auth_type: 'subscription' },
        order: { priority: 'ASC', id: 'ASC' },
      }),
      this.enabled.find({ where: { agent_id: agentId } }),
    ]);
    const allowed = new Set(access.map((row) => row.tenant_provider_id));
    const active = connections.filter(
      (c) => allowed.has(c.id) && !this.quota.isQuotaExhausted(c.id),
    );
    const connectionModels = new Map(
      active.map((connection) => [
        connection.id,
        new Set(this.discovery.modelsForConnection(connection).map((model) => model.id)),
      ]),
    );
    const needsTools = Array.isArray(body?.tools) && body.tools.length > 0;
    const needsImages =
      Array.isArray(body?.messages) &&
      body.messages.some(
        (message: { content?: unknown }) =>
          Array.isArray(message.content) &&
          message.content.some(
            (part: { type?: string }) => part.type === 'image_url' || part.type === 'input_image',
          ),
      );
    const eligible = diversifyModels(
      models.filter(
        (model) =>
          model.authType === 'subscription' &&
          (!needsTools || !model.capabilities || model.capabilities.includes('tools')) &&
          (!needsImages || !model.inputModalities || model.inputModalities.includes('image')),
      ),
    );
    const routes: ModelRoute[] = [];
    for (const model of eligible) {
      const connection = active.find(
        (c) => c.provider === model.provider && connectionModels.get(c.id)?.has(model.id),
      );
      if (!connection) continue;
      routes.push({
        provider: connection.provider,
        authType: 'subscription',
        model: model.id,
        keyLabel: connection.label,
      });
      if (routes.length === GODMODE_MODELS_LIMIT[config.mode]) break;
    }
    return { config, routes };
  }
}
