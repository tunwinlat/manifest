import { Body, Controller, Get, Param, Put } from '@nestjs/common';
import { IsBoolean, IsIn } from 'class-validator';
import { GODMODE_MODES, type GodmodeMode } from 'manifest-shared';
import { TenantCtx, TenantContext } from '../../common/decorators/tenant-context.decorator';
import { ResolveAgentService } from '../routing-core/resolve-agent.service';
import { AgentNameParamDto } from '../dto/routing.dto';
import { GodmodeService } from './godmode.service';

export class UpdateGodmodeDto {
  @IsBoolean()
  enabled!: boolean;

  @IsIn(GODMODE_MODES)
  mode!: GodmodeMode;
}

@Controller('api/v1/agents/:agentName/godmode')
export class GodmodeController {
  constructor(
    private readonly resolveAgent: ResolveAgentService,
    private readonly godmode: GodmodeService,
  ) {}

  @Get()
  async get(@TenantCtx() ctx: TenantContext, @Param() params: AgentNameParamDto) {
    const agent = await this.resolveAgent.resolve(ctx.tenantId, params.agentName);
    return this.godmode.plan(agent.id, agent.tenant_id);
  }

  @Put()
  async put(
    @TenantCtx() ctx: TenantContext,
    @Param() params: AgentNameParamDto,
    @Body() body: UpdateGodmodeDto,
  ) {
    const agent = await this.resolveAgent.resolve(ctx.tenantId, params.agentName);
    await this.godmode.update(agent.id, agent.tenant_id, body);
    this.resolveAgent.invalidate(agent.tenant_id, agent.name);
    return this.godmode.plan(agent.id, agent.tenant_id);
  }
}
