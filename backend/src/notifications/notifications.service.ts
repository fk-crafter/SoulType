import { Injectable, Logger } from '@nestjs/common';
import { Cron } from '@nestjs/schedule';
import { PrismaService } from '../prisma/prisma.service';
import * as webpush from 'web-push';

export class PushSubscriptionKeysDto {
  p256dh!: string;
  auth!: string;
}

export class PushSubscriptionDto {
  endpoint!: string;
  keys!: PushSubscriptionKeysDto;
}

export interface PushPayload {
  title: string;
  body: string;
  url?: string;
  tag?: string;
}

@Injectable()
export class NotificationsService {
  private readonly logger = new Logger(NotificationsService.name);

  private readonly publicKey = process.env.VAPID_PUBLIC_KEY || '';
  private readonly privateKey = process.env.VAPID_PRIVATE_KEY || '';
  private readonly subject =
    process.env.VAPID_SUBJECT || 'mailto:khhfofo93@gmail.com';
  private lastMorningBroadcastDate: string | null = null;
  private lastEveningBroadcastDate: string | null = null;
  private lastSundayBroadcastDate: string | null = null;

  constructor(private prisma: PrismaService) {
    if (this.publicKey && this.privateKey) {
      try {
        webpush.setVapidDetails(this.subject, this.publicKey, this.privateKey);
        this.logger.log('VAPID details configured successfully');
      } catch (err) {
        this.logger.error('Failed to configure VAPID details', err);
      }
    } else {
      this.logger.warn(
        'VAPID keys are not configured in environment variables',
      );
    }
  }

  getPublicKey(): string {
    return this.publicKey;
  }

  async subscribe(userId: string, dto: PushSubscriptionDto) {
    if (!dto.endpoint || !dto.keys?.p256dh || !dto.keys?.auth) {
      throw new Error('Invalid subscription payload');
    }

    return this.prisma.pushSubscription.upsert({
      where: { endpoint: dto.endpoint },
      create: {
        userId,
        endpoint: dto.endpoint,
        p256dh: dto.keys.p256dh,
        auth: dto.keys.auth,
      },
      update: {
        userId,
        p256dh: dto.keys.p256dh,
        auth: dto.keys.auth,
      },
    });
  }

  async unsubscribe(userId: string, endpoint: string) {
    return this.prisma.pushSubscription.deleteMany({
      where: {
        userId,
        endpoint,
      },
    });
  }

  async getStatus(
    userId: string,
  ): Promise<{ subscribed: boolean; count: number }> {
    const count = await this.prisma.pushSubscription.count({
      where: { userId },
    });
    return {
      subscribed: count > 0,
      count,
    };
  }

  async sendToUser(
    userId: string,
    payload: PushPayload,
  ): Promise<{ success: number; failed: number }> {
    const subscriptions = await this.prisma.pushSubscription.findMany({
      where: { userId },
    });

    if (subscriptions.length === 0) {
      return { success: 0, failed: 0 };
    }

    let success = 0;
    let failed = 0;

    const notificationPayload = JSON.stringify({
      title: payload.title,
      body: payload.body,
      url: payload.url || '/dashboard',
      tag: payload.tag || 'selfmap-notification',
      icon: '/logo.png',
      badge: '/favicon.ico',
    });

    for (const sub of subscriptions) {
      const pushConfig = {
        endpoint: sub.endpoint,
        keys: {
          p256dh: sub.p256dh,
          auth: sub.auth,
        },
      };

      try {
        await webpush.sendNotification(pushConfig, notificationPayload);
        success++;
      } catch (err: unknown) {
        const webPushErr = err as { message?: string; statusCode?: number };
        this.logger.warn(
          `Push failed for endpoint ${sub.endpoint}: ${webPushErr.message ?? 'Unknown error'}`,
        );
        failed++;
        if (webPushErr.statusCode === 404 || webPushErr.statusCode === 410) {
          await this.prisma.pushSubscription
            .delete({
              where: { endpoint: sub.endpoint },
            })
            .catch(() => null);
        }
      }
    }

    return { success, failed };
  }

  async sendTestNotification(userId: string, userLang: string = 'fr') {
    const isFr = userLang.toLowerCase().startsWith('fr');
    const title = isFr
      ? 'Le Sanctuaire vous salue 🌿'
      : 'The Sanctuary greets you 🌿';
    const body = isFr
      ? 'Vos notifications sont parfaitement configurées. Votre Soul Coach veille sur votre parcours.'
      : 'Your notifications are properly configured. Your Soul Coach watches over your journey.';

    return this.sendToUser(userId, {
      title,
      body,
      url: '/journal',
    });
  }

  private getTodayKey(): string {
    return new Date().toISOString().slice(0, 10);
  }

  @Cron('0 9 * * *', { timeZone: 'Europe/Paris' })
  async handleScheduledMorningReminders() {
    return this.broadcastMorningReminders();
  }

  @Cron('0 20 * * *', { timeZone: 'Europe/Paris' })
  async handleScheduledEveningReminders() {
    return this.broadcastEveningReminders();
  }

  @Cron('0 18 * * 0', { timeZone: 'Europe/Paris' })
  async handleScheduledSundaySynthesisReminders() {
    return this.broadcastSundaySynthesisReminders();
  }

  async broadcastMorningReminders(force = false) {
    const today = this.getTodayKey();
    if (!force && this.lastMorningBroadcastDate === today) {
      return { skipped: true, reason: 'Already sent today' };
    }
    this.lastMorningBroadcastDate = today;

    const subscriberRows = await this.prisma.pushSubscription.findMany({
      distinct: ['userId'],
      select: { userId: true },
    });

    let sentUsers = 0;
    let totalDelivered = 0;

    for (const { userId } of subscriberRows) {
      const user = await this.prisma.user.findUnique({
        where: { id: userId },
        select: { name: true, insight: true },
      });

      const isEn =
        Boolean(user?.insight) &&
        /\b(the|your|you|with|and)\b/i.test(user?.insight || '') &&
        !/[éèêàùçîôœ]/i.test(user?.insight || '');

      const firstName = user?.name ? user.name.split(' ')[0] : '';

      const payload: PushPayload = isEn
        ? {
            title: firstName
              ? `Good morning, ${firstName} ☀️`
              : 'Good morning ☀️',
            body: 'Start your day with clarity: check in with your Soul Coach or write a quick morning note.',
            url: '/chat',
            tag: `morning-checkin-${today}`,
          }
        : {
            title: firstName ? `Bonjour ${firstName} ☀️` : 'Bonjour ☀️',
            body: 'Commencez la journée avec clarté : échangez avec votre Soul Coach ou notez votre intention du matin.',
            url: '/chat',
            tag: `morning-checkin-${today}`,
          };

      const res = await this.sendToUser(userId, payload);
      if (res.success > 0) {
        sentUsers++;
        totalDelivered += res.success;
      }
    }

    this.logger.log(
      `[Morning Reminders] Sent to ${sentUsers} user(s) (${totalDelivered} device(s))`,
    );
    return { skipped: false, sentUsers, totalDelivered };
  }

  async broadcastEveningReminders(force = false) {
    const today = this.getTodayKey();
    if (!force && this.lastEveningBroadcastDate === today) {
      return { skipped: true, reason: 'Already sent today' };
    }
    this.lastEveningBroadcastDate = today;

    const subscriberRows = await this.prisma.pushSubscription.findMany({
      distinct: ['userId'],
      select: { userId: true },
    });

    const startOfDay = new Date();
    startOfDay.setHours(0, 0, 0, 0);

    let sentUsers = 0;
    let totalDelivered = 0;

    for (const { userId } of subscriberRows) {
      const hasEntryToday = await this.prisma.journalEntry.count({
        where: {
          userId,
          createdAt: { gte: startOfDay },
        },
      });

      if (hasEntryToday > 0) continue;

      const user = await this.prisma.user.findUnique({
        where: { id: userId },
        select: { name: true, insight: true },
      });

      const isEn =
        Boolean(user?.insight) &&
        /\b(the|your|you|with|and)\b/i.test(user?.insight || '') &&
        !/[éèêàùçîôœ]/i.test(user?.insight || '');

      const firstName = user?.name ? user.name.split(' ')[0] : '';

      const payload: PushPayload = isEn
        ? {
            title: firstName
              ? `Evening Sanctuary, ${firstName} 🌿`
              : 'Your Evening Sanctuary 🌿',
            body: 'Take a quiet moment tonight to write down your thoughts in your journal.',
            url: '/journal',
            tag: `evening-journal-${today}`,
          }
        : {
            title: firstName
              ? `Le Sanctuaire du soir, ${firstName} 🌿`
              : 'Votre Sanctuaire du soir 🌿',
            body: 'Prenez un instant calme ce soir pour déposer vos pensées dans votre journal.',
            url: '/journal',
            tag: `evening-journal-${today}`,
          };

      const res = await this.sendToUser(userId, payload);
      if (res.success > 0) {
        sentUsers++;
        totalDelivered += res.success;
      }
    }

    this.logger.log(
      `[Evening Reminders] Sent to ${sentUsers} user(s) (${totalDelivered} device(s))`,
    );
    return { skipped: false, sentUsers, totalDelivered };
  }

  async broadcastSundaySynthesisReminders(force = false) {
    const today = this.getTodayKey();
    if (!force && this.lastSundayBroadcastDate === today) {
      return { skipped: true, reason: 'Already sent today' };
    }
    this.lastSundayBroadcastDate = today;

    const subscriberRows = await this.prisma.pushSubscription.findMany({
      distinct: ['userId'],
      select: { userId: true },
    });

    let sentUsers = 0;
    let totalDelivered = 0;

    for (const { userId } of subscriberRows) {
      const user = await this.prisma.user.findUnique({
        where: { id: userId },
        select: { name: true, insight: true },
      });

      const isEn =
        Boolean(user?.insight) &&
        /\b(the|your|you|with|and)\b/i.test(user?.insight || '') &&
        !/[éèêàùçîôœ]/i.test(user?.insight || '');

      const payload: PushPayload = isEn
        ? {
            title: 'Your Weekly Synthesis is Ready ✨',
            body: 'Discover the emotional climate and key insights of your week in your Sanctuary.',
            url: '/dashboard',
            tag: `sunday-synthesis-${today}`,
          }
        : {
            title: 'Votre Synthèse Hebdomadaire est prête ✨',
            body: 'Découvrez le climat émotionnel et les enseignements de votre semaine dans votre Sanctuaire.',
            url: '/dashboard',
            tag: `sunday-synthesis-${today}`,
          };

      const res = await this.sendToUser(userId, payload);
      if (res.success > 0) {
        sentUsers++;
        totalDelivered += res.success;
      }
    }

    this.logger.log(
      `[Sunday Synthesis Reminders] Sent to ${sentUsers} user(s) (${totalDelivered} device(s))`,
    );
    return { skipped: false, sentUsers, totalDelivered };
  }
}
