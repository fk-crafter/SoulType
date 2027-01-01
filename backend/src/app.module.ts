import { Module } from '@nestjs/common';
import { APP_GUARD } from '@nestjs/core';
import { ConfigModule } from '@nestjs/config';
import { ScheduleModule } from '@nestjs/schedule';
import { ThrottlerModule, ThrottlerGuard } from '@nestjs/throttler';
import { AppController } from './app.controller';
import { AppService } from './app.service';
import { ChatModule } from './chat/chat.module';
import { JournalModule } from './journal/journal.module';
import { AiService } from './ai/ai.service';
import { PrismaModule } from './prisma/prisma.module';
import { UserController } from './user/user.controller';
import { PolarModule } from './polar/polar.module';
import { SynthesisModule } from './synthesis/synthesis.module';
import { NotificationsModule } from './notifications/notifications.module';
import { CompatibilityModule } from './compatibility/compatibility.module';

@Module({
  imports: [
    ConfigModule.forRoot(),
    ScheduleModule.forRoot(),
    ThrottlerModule.forRoot([
      {
        ttl: 60000,
        limit: 60,
      },
    ]),
    ChatModule,
    JournalModule,
    PrismaModule,
    PolarModule,
    SynthesisModule,
    NotificationsModule,
    CompatibilityModule,
  ],
  controllers: [AppController, UserController],
  providers: [
    AppService,
    AiService,
    {
      provide: APP_GUARD,
      useClass: ThrottlerGuard,
    },
  ],
})
export class AppModule {}
