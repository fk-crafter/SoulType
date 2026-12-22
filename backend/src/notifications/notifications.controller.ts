import {
  Controller,
  Get,
  Post,
  Body,
  Req,
  Headers,
  UnauthorizedException,
} from '@nestjs/common';
import { SkipThrottle } from '@nestjs/throttler';
import {
  NotificationsService,
  PushSubscriptionDto,
} from './notifications.service';
import type { Request } from 'express';
import { auth } from '../auth';
import { fromNodeHeaders } from 'better-auth/node';

@Controller('api/notifications')
export class NotificationsController {
  constructor(private readonly notificationsService: NotificationsService) {}

  private async getUserId(req: Request): Promise<string> {
    const session = await auth.api.getSession({
      headers: fromNodeHeaders(req.headers),
    });
    if (!session?.user?.id) {
      throw new UnauthorizedException('User not authenticated');
    }
    return session.user.id;
  }

  @Get('public-key')
  getPublicKey() {
    return {
      publicKey: this.notificationsService.getPublicKey(),
    };
  }

  @Get('status')
  async getStatus(@Req() req: Request) {
    const userId = await this.getUserId(req);
    return this.notificationsService.getStatus(userId);
  }

  @Post('subscribe')
  async subscribe(@Req() req: Request, @Body() body: PushSubscriptionDto) {
    const userId = await this.getUserId(req);
    return this.notificationsService.subscribe(userId, body);
  }

  @Post('unsubscribe')
  async unsubscribe(@Req() req: Request, @Body('endpoint') endpoint: string) {
    const userId = await this.getUserId(req);
    return this.notificationsService.unsubscribe(userId, endpoint);
  }

  @Post('test')
  async sendTest(
    @Req() req: Request,
    @Headers('x-user-lang') userLang: string = 'fr',
  ) {
    const userId = await this.getUserId(req);
    return this.notificationsService.sendTestNotification(userId, userLang);
  }

  @Get('cron/morning')
  @SkipThrottle()
  async triggerVercelMorningCron(
    @Headers('authorization') authHeader?: string,
    @Headers('x-cron-secret') cronHeader?: string,
  ) {
    this.verifyCronAuth(authHeader, cronHeader);
    return this.notificationsService.broadcastMorningReminders(false);
  }

  @Get('cron/evening')
  @SkipThrottle()
  async triggerVercelEveningCron(
    @Headers('authorization') authHeader?: string,
    @Headers('x-cron-secret') cronHeader?: string,
  ) {
    this.verifyCronAuth(authHeader, cronHeader);
    return this.notificationsService.broadcastEveningReminders(false);
  }

  @Get('cron/sunday')
  @SkipThrottle()
  async triggerVercelSundayCron(
    @Headers('authorization') authHeader?: string,
    @Headers('x-cron-secret') cronHeader?: string,
  ) {
    this.verifyCronAuth(authHeader, cronHeader);
    return this.notificationsService.broadcastSundaySynthesisReminders(false);
  }

  @Post('cron/trigger')
  @SkipThrottle()
  async triggerScheduledReminders(
    @Headers('authorization') authHeader?: string,
    @Headers('x-cron-secret') cronHeader?: string,
    @Body() body?: { type?: 'morning' | 'evening' | 'sunday'; force?: boolean },
  ) {
    this.verifyCronAuth(authHeader, cronHeader);

    const type = body?.type || 'evening';
    const force = Boolean(body?.force);

    if (type === 'morning') {
      return this.notificationsService.broadcastMorningReminders(force);
    }

    if (type === 'sunday') {
      return this.notificationsService.broadcastSundaySynthesisReminders(force);
    }

    return this.notificationsService.broadcastEveningReminders(force);
  }

  private verifyCronAuth(authHeader?: string, cronHeader?: string) {
    const expectedSecret = (
      process.env.CRON_SECRET ||
      process.env.BETTER_AUTH_SECRET ||
      ''
    ).trim();

    const bearerToken = authHeader?.startsWith('Bearer ')
      ? authHeader.slice(7).trim()
      : '';
    const providedSecret = bearerToken || (cronHeader || '').trim();

    if (!expectedSecret || providedSecret !== expectedSecret) {
      throw new UnauthorizedException('Invalid cron secret');
    }
  }
}
