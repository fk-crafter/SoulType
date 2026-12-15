# SoulType

> **Your AI-powered introspection sanctuary** — MBTI personality test, daily emotional journal, personalized AI companion, and weekly psychological syntheses.

🌐 **Live app:** [www.soultype.app](https://www.soultype.app)

---

## ✨ Features

- **MBTI Personality Quiz (20 questions):** Full calculation across all 4 axes (E/I, S/N, T/F, J/P) plus the Identity axis (Assertive / Turbulent), back navigation, detailed results, and generated avatar.
- **Personalized AI Companion:** Conversations tailored to your MBTI profile and journal history.
- **Daily Journal:** Mood tracking, guided reflection, and personal history.
- **Weekly AI Synthesis:** Analysis of your emotional and psychological patterns with actionable insights.
- **Reminders & Push Notifications (PWA):** Installable on mobile and desktop with scheduled reminders (evening check-in & Sunday review).
- **Secure Authentication:** Sign up, sign in, and password reset via email (Better Auth + Resend).
- **Pro Subscription:** Billing and customer portal powered by Polar with verified webhooks.
- **Multilingual:** Available in **English** and **French** (`i18next`).

---

## 🛠️ Tech Stack

### Frontend
- **Framework:** [TanStack Start](https://tanstack.com/start) (React 19, TanStack Router, Vite 8, Nitro)
- **Styling & UI:** Tailwind CSS v4, HeroUI, Radix UI, Lucide React, Motion
- **State & Validation:** Zustand, Zod
- **Internationalization:** i18next / react-i18next
- **Testing:** Vitest, Testing Library

### Backend
- **Framework:** [NestJS 11](https://nestjs.com/) (Express)
- **Database:** PostgreSQL + [Prisma 7](https://www.prisma.io/) (`@prisma/adapter-pg`)
- **Authentication:** [Better Auth](https://www.better-auth.com/)
- **AI:** OpenAI-compatible API (Groq)
- **Email:** Resend
- **Payments:** Polar (Checkout Links + webhooks verified via `standardwebhooks`)
- **Notifications:** Web Push (`web-push`) + `@nestjs/schedule`
- **Security:** `@nestjs/throttler` (rate limiting), global `ValidationPipe`, verified sessions

### Deployment
- **Frontend:** Vercel (`www.soultype.app`) + Vercel Crons for scheduled reminders
- **Backend:** Render

---

## 📁 Project Structure

```text
.
├── src/                    # TanStack Start frontend
│   ├── routes/             # File-based pages and routes
│   ├── components/         # UI components
│   ├── lib/                # API, auth, Polar, and i18n clients
│   └── locales/            # EN / FR translations
├── public/                 # Static assets & PWA manifest
├── backend/                # NestJS API
│   ├── prisma/             # Prisma schema and migrations
│   └── src/
│       ├── ai/             # AI service (Groq)
│       ├── chat/           # AI companion conversations
│       ├── journal/        # Journal entries
│       ├── synthesis/      # Weekly syntheses
│       ├── notifications/  # Web Push & scheduled reminders
│       ├── polar/          # Polar subscription webhooks
│       └── user/           # Profile, MBTI, and preferences
└── vercel.json             # Vercel configuration & Crons
```

---

## 🚀 Getting Started

### Prerequisites
- **Node.js** 22+
- **pnpm**
- A **PostgreSQL** database

### 1. Clone the repository

```bash
git clone https://github.com/fk-crafter/SoulType.git
cd SoulType
```

### 2. Install dependencies

```bash
# Frontend
pnpm install

# Backend
cd backend && pnpm install
```

### 3. Configure environment variables

Create a `.env` file at the project root (frontend):

```env
VITE_API_URL=http://localhost:3001
VITE_POLAR_CHECKOUT_URL=
VITE_POLAR_YEARLY_CHECKOUT_URL=
VITE_POLAR_PORTAL_URL=
VITE_VAPID_PUBLIC_KEY=
```

Create a `backend/.env` file:

```env
DATABASE_URL=postgresql://user:password@localhost:5432/soultype
BETTER_AUTH_SECRET=
BETTER_AUTH_URL=http://localhost:3001
FRONTEND_URL=http://localhost:3000

GROQ_API_KEY=
RESEND_API_KEY=
EMAIL_FROM="SoulType <no-reply@soultype.app>"

POLAR_WEBHOOK_SECRET=
VAPID_PUBLIC_KEY=
VAPID_PRIVATE_KEY=
VAPID_SUBJECT=mailto:contact@soultype.app
CRON_SECRET=
```

### 4. Database & development servers

```bash
# Generate Prisma client and push schema
cd backend
pnpm prisma generate
pnpm prisma db push

# Start backend (port 3001)
pnpm start:dev
```

In a second terminal at the project root:

```bash
# Start frontend (port 3000)
pnpm dev
```

---

## 📜 Useful Scripts

| Scope | Command | Description |
| :--- | :--- | :--- |
| Frontend | `pnpm dev` | Start development server |
| Frontend | `pnpm build` | Build for production |
| Frontend | `pnpm test` | Run Vitest tests |
| Frontend | `pnpm lint` / `pnpm format` | Lint and format with ESLint/Prettier |
| Backend | `pnpm start:dev` | Start NestJS in watch mode |
| Backend | `pnpm build` | Compile backend |
| Backend | `pnpm test` | Run Jest tests |

---

## 📄 License

Private project — All rights reserved.
