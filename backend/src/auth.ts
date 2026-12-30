import 'dotenv/config';
import { betterAuth } from 'better-auth';
import { prismaAdapter } from 'better-auth/adapters/prisma';
import { PrismaClient } from '@prisma/client';
import { Pool } from 'pg';
import { PrismaPg } from '@prisma/adapter-pg';

const connectionString = process.env.DATABASE_URL;
export const pgPool = new Pool({
  connectionString,
  max: 10,
  idleTimeoutMillis: 30000,
  connectionTimeoutMillis: 10000,
  ssl: { rejectUnauthorized: false },
});
export const prismaAdapterInstance = new PrismaPg(pgPool);

export const prisma = new PrismaClient({ adapter: prismaAdapterInstance });

async function sendTransactionalEmail({
  to,
  subject,
  html,
}: {
  to: string;
  subject: string;
  html: string;
}) {
  const resendApiKey = (process.env.RESEND_API_KEY || '').trim();
  const fromAddress = (
    process.env.EMAIL_FROM || 'SoulType <no-reply@soultype.app>'
  ).trim();

  if (resendApiKey) {
    try {
      const res = await fetch('https://api.resend.com/emails', {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${resendApiKey}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          from: fromAddress,
          to: [to],
          subject,
          html,
        }),
      });

      if (!res.ok) {
        const errBody = await res.text();
        console.error(`[Resend Error ${res.status}]`, errBody);
      }
      return;
    } catch (err) {
      console.error('[Resend Network Error]', err);
    }
  }

  const fallbackWebhook = (process.env.GOOGLE_WEBHOOK_URL || '').trim();
  if (fallbackWebhook) {
    await fetch(fallbackWebhook, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ to, subject, html }),
    }).catch((err) => console.error('Webhook error:', err));
  }
}

export const auth = betterAuth({
  database: prismaAdapter(prisma, {
    provider: 'postgresql',
  }),
  baseURL: process.env.BETTER_AUTH_URL || 'http://localhost:3001/api/auth',
  trustHost: true,
  trustedOrigins: [
    'http://localhost:3000',
    'http://localhost:3001',
    'https://self-map-beta.vercel.app',
    'https://www.soultype.app',
    'https://soultype.app',
  ],
  session: {
    expiresIn: 60 * 60 * 24 * 30,
    updateAge: 60 * 60 * 24,
  },
  socialProviders: {
    google: {
      clientId: process.env.GOOGLE_CLIENT_ID || '',
      clientSecret: process.env.GOOGLE_CLIENT_SECRET || '',
    },
  },
  emailAndPassword: {
    enabled: true,
    requireEmailVerification: true,
    sendResetPassword({ user, token }) {
      const frontendBaseUrl =
        process.env.FRONTEND_URL || 'https://www.soultype.app';
      const resetUrl = `${frontendBaseUrl}/reset-password?token=${token}`;

      void sendTransactionalEmail({
        to: user.email,
        subject: 'SoulType - Reset your password',
        html: `
            <div style="background-color: #001809; color: #c9ebd0; padding: 40px 20px; font-family: sans-serif; text-align: center;">
              <h1 style="color: #e9c349; font-family: serif; font-weight: normal;">SoulType</h1>
              <p>Hello ${user.name},</p>
              <p>A request was made to reset your sanctuary key (password).</p>
              <a href="${resetUrl}" style="background-color: #e9c349; color: #001809; padding: 12px 24px; text-decoration: none; border-radius: 30px; display: inline-block; margin-top: 20px; font-weight: bold; font-size: 14px;">RESET MY PASSWORD</a>
              <p style="margin-top: 24px; font-size: 12px; color: #c8c5d0; opacity: 0.6;">If you did not request this, you can safely ignore this email.</p>
            </div>
          `,
      });

      return Promise.resolve();
    },
  },
  user: {
    deleteUser: {
      enabled: true,
    },
    additionalFields: {
      type: { type: 'string', required: false, input: true },
      gender: { type: 'string', required: false, input: true },
      insight: { type: 'string', required: false, input: true },
      avatarSeed: { type: 'string', required: false, input: true },
      scores: { type: 'string', required: false, input: true },
      hasSeenTour: {
        type: 'boolean',
        required: false,
        defaultValue: false,
        input: true,
      },
      plan: {
        type: 'string',
        required: false,
        defaultValue: 'FREE',
        input: false,
      },
      isAdmin: {
        type: 'boolean',
        required: false,
        defaultValue: false,
        input: false,
      },
      cancelAtPeriodEnd: {
        type: 'boolean',
        required: false,
        defaultValue: false,
        input: false,
      },
      currentPeriodEnd: { type: 'date', required: false, input: false },
      subscriptionStatus: { type: 'string', required: false, input: false },
    },
    changeEmail: { enabled: true },
  },
  databaseHooks: {
    user: {
      create: {
        before(user, ctx) {
          const betaCode = (ctx?.headers?.get('x-beta-code') || '').trim();
          const expectedBetaCode = process.env.BETA_ACCESS_CODE || 'USERBETA';
          const assignedPlan =
            betaCode && betaCode === expectedBetaCode ? 'BETA' : 'FREE';

          return Promise.resolve({
            data: {
              ...user,
              plan: assignedPlan,
            },
          });
        },
      },
      update: {
        before(data) {
          const safeData = { ...data } as Record<string, unknown>;
          delete safeData.plan;
          delete safeData.isAdmin;
          return Promise.resolve({
            data: safeData,
          });
        },
      },
    },
  },
  advanced: {
    ipAddress: {
      ipAddressHeaders: [
        'x-vercel-forwarded-for',
        'x-real-ip',
        'cf-connecting-ip',
        'x-forwarded-for',
      ],
    },
    defaultCookieAttributes: {
      sameSite: 'lax',
      secure: true,
    },
  },
  emailVerification: {
    sendOnSignUp: true,
    sendVerificationEmail({ user, url }) {
      const token = new URL(url).searchParams.get('token');
      const frontendBaseUrl =
        process.env.FRONTEND_URL || 'https://www.soultype.app';
      const frontendVerifyUrl = `${frontendBaseUrl}/verify?token=${token}`;

      void sendTransactionalEmail({
        to: user.email,
        subject: 'Unlock your Sanctuary - Verify your email',
        html: `
            <div style="background-color: #001809; color: #c9ebd0; padding: 40px 20px; font-family: sans-serif; text-align: center;">
              <h1 style="color: #e9c349; font-family: serif; font-weight: normal;">SoulType</h1>
              <p>Welcome to your journey, ${user.name}.</p>
              <p>Please verify your email address to enter the sanctuary.</p>
              <a href="${frontendVerifyUrl}" style="background-color: #e9c349; color: #001809; padding: 12px 24px; text-decoration: none; border-radius: 30px; display: inline-block; margin-top: 20px; font-weight: bold; font-size: 14px;">VERIFY MY EMAIL</a>
            </div>
          `,
      });

      return Promise.resolve();
    },
  },
});
