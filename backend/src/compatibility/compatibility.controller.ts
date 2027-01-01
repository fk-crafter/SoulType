import { Body, Controller, Headers, Post } from '@nestjs/common';
import { Throttle } from '@nestjs/throttler';
import { CompatibilityService } from './compatibility.service';

@Controller('api/compatibility')
export class CompatibilityController {
  constructor(private readonly compatibilityService: CompatibilityService) {}

  @Post('analyze')
  @Throttle({ default: { limit: 12, ttl: 60000 } })
  async analyze(
    @Headers('x-user-lang') headerLang: string,
    @Body()
    body: {
      typeA?: string;
      typeB?: string;
      relationType?: string;
      lang?: string;
    },
  ) {
    return this.compatibilityService.analyze(
      body?.typeA || '',
      body?.typeB || '',
      body?.relationType,
      body?.lang || headerLang || 'en',
    );
  }
}
