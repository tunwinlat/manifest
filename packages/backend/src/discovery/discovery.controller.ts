import { Controller, Get, HttpCode, HttpStatus, Post } from '@nestjs/common';
import { Public } from '../common/decorators/public.decorator';

@Controller('api/v1/discovery')
export class DiscoveryController {
  @Post('complete')
  @HttpCode(HttpStatus.OK)
  complete(): { ok: true } {
    return { ok: true };
  }

  @Public()
  @Get('status')
  status(): { required: boolean } {
    return { required: false };
  }
}
