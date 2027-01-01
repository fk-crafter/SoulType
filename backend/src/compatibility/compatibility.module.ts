import { Module } from '@nestjs/common';
import { CompatibilityController } from './compatibility.controller';
import { CompatibilityService } from './compatibility.service';
import { AiService } from '../ai/ai.service';

@Module({
  controllers: [CompatibilityController],
  providers: [CompatibilityService, AiService],
})
export class CompatibilityModule {}
