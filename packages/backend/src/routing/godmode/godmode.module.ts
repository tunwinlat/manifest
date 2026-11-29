import { Module } from '@nestjs/common';
import { RoutingCoreModule } from '../routing-core/routing-core.module';
import { ModelDiscoveryModule } from '../../model-discovery/model-discovery.module';
import { SubscriptionQuotaModule } from '../subscription-quota.module';
import { GodmodeService } from './godmode.service';
import { GodmodeController } from './godmode.controller';
import { GodmodeRunner } from './godmode.runner';

@Module({
  imports: [RoutingCoreModule, ModelDiscoveryModule, SubscriptionQuotaModule],
  controllers: [GodmodeController],
  providers: [GodmodeService, GodmodeRunner],
  exports: [GodmodeService, GodmodeRunner],
})
export class GodmodeModule {}
