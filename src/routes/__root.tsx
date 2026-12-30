import React, { Suspense, useEffect } from 'react'
import { detectBrowserLanguage } from '../i18n'
import {
  HeadContent,
  Scripts,
  createRootRoute,
  Outlet,
  useRouterState,
} from '@tanstack/react-router'
import { useTranslation } from 'react-i18next'
import { authClient } from '@/lib/auth-client'
import { useUserStore } from '@/store/userStore'
import { Toaster } from 'sonner'
import { RegisterServiceWorker } from '@/components/RegisterServiceWorker'
import { DashboardBottomNav } from '@/components/layout/DashboardBottomNav'

import appCss from '../styles.css?url'

const THEME_INIT_SCRIPT = `(function(){try{var stored=window.localStorage.getItem('theme');var mode=(stored==='light'||stored==='dark'||stored==='auto')?stored:'auto';var prefersDark=window.matchMedia('(prefers-color-scheme: dark)').matches;var resolved=mode==='auto'?(prefersDark?'dark':'light'):mode;var root=document.documentElement;root.classList.remove('light','dark');root.classList.add(resolved);if(mode==='auto'){root.removeAttribute('data-theme')}else{root.setAttribute('data-theme',mode)}root.style.colorScheme=resolved;}catch(e){}})();`

const LazyDevtools = import.meta.env.PROD
  ? () => null
  : React.lazy(() =>
      Promise.all([
        import('@tanstack/react-devtools'),
        import('@tanstack/react-router-devtools'),
      ]).then(([core, router]) => {
        return {
          default: () => (
            <core.TanStackDevtools
              config={{ position: 'bottom-right' }}
              plugins={[
                {
                  name: 'Tanstack Router',
                  render: <router.TanStackRouterDevtoolsPanel />,
                },
              ]}
            />
          ),
        }
      }),
    )

export const Route = createRootRoute({
  head: () => ({
    meta: [
      {
        charSet: 'utf-8',
      },
      {
        name: 'viewport',
        content:
          'width=device-width, initial-scale=1.0, maximum-scale=1.0, user-scalable=0',
      },
      {
        title: 'SoulType — AI Personality Test, Daily Journal & Soul Coach',
      },
      {
        name: 'description',
        content:
          'Discover your MBTI archetype, talk with your personalized AI Soul Coach, track your daily emotional journal, and unlock weekly psychological syntheses.',
      },
      {
        property: 'og:type',
        content: 'website',
      },
      {
        property: 'og:site_name',
        content: 'SoulType',
      },
      {
        property: 'og:url',
        content: 'https://www.soultype.app',
      },
      {
        property: 'og:title',
        content: 'SoulType — Discover Your Archetype. Master Your Mind.',
      },
      {
        property: 'og:description',
        content:
          'AI-powered introspection sanctuary: free MBTI personality test, personalized AI Soul Coach, daily emotional journal, and weekly psychological syntheses.',
      },
      {
        property: 'og:image',
        content: 'https://www.soultype.app/og-image.png',
      },
      {
        property: 'og:image:width',
        content: '1200',
      },
      {
        property: 'og:image:height',
        content: '630',
      },
      {
        property: 'og:image:alt',
        content: 'SoulType — AI Introspection Sanctuary',
      },
      {
        name: 'twitter:card',
        content: 'summary_large_image',
      },
      {
        name: 'twitter:title',
        content: 'SoulType — Discover Your Archetype. Master Your Mind.',
      },
      {
        name: 'twitter:description',
        content:
          'Free MBTI personality test, personalized AI Soul Coach, daily journal, and weekly syntheses.',
      },
      {
        name: 'twitter:image',
        content: 'https://www.soultype.app/og-image.png',
      },
      {
        name: 'theme-color',
        content: '#001809',
      },
      {
        name: 'apple-mobile-web-app-capable',
        content: 'yes',
      },
      {
        name: 'apple-mobile-web-app-status-bar-style',
        content: 'default',
      },
      {
        name: 'apple-mobile-web-app-title',
        content: 'SoulType',
      },
      {
        name: 'mobile-web-app-capable',
        content: 'yes',
      },
    ],
    links: [
      {
        rel: 'stylesheet',
        href: appCss,
      },
      {
        rel: 'apple-touch-icon',
        href: '/logo.png?v=5',
      },
      {
        rel: 'canonical',
        href: 'https://www.soultype.app',
      },
    ],
    scripts: [
      {
        type: 'application/ld+json',
        children: JSON.stringify({
          '@context': 'https://schema.org',
          '@type': 'WebApplication',
          name: 'SoulType',
          url: 'https://www.soultype.app',
          applicationCategory: 'LifestyleApplication',
          operatingSystem: 'All',
          description:
            'AI-powered introspection sanctuary: free MBTI personality test, personalized AI Soul Coach, daily emotional journal, and weekly psychological syntheses.',
          image: 'https://www.soultype.app/og-image.png',
          offers: {
            '@type': 'Offer',
            price: '0',
            priceCurrency: 'EUR',
          },
        }),
      },
    ],
  }),
  component: () => (
    <RootDocument>
      <Outlet />
    </RootDocument>
  ),
  notFoundComponent: () => (
    <div className="flex min-h-screen items-center justify-center bg-[#001809] relative overflow-hidden">
      <div className="absolute w-125 h-125 rounded-full bg-[#c5c0fe] opacity-10 blur-[80px] pointer-events-none z-0" />
      <div className="relative z-10 p-12 text-center rounded-[2rem] border border-white/5 bg-[rgba(197,192,254,0.02)] backdrop-blur-xl shadow-2xl">
        <h1 className="font-serif text-8xl font-normal text-[#e9c349]">404</h1>
        <p className="mt-4 text-lg text-[#c8c5d0]">
          This dimension doesn't exist.
        </p>
        <a
          href="/"
          className="mt-8 inline-block px-8 py-4 bg-[#e9c349] text-[#001809] font-bold rounded-full no-underline hover:bg-[#e9c349]/90 transition-transform active:scale-95 shadow-[0_0_15px_rgba(233,195,73,0.2)]"
        >
          Return to Sanctuary
        </a>
      </div>
    </div>
  ),
})

function RootDocument({ children }: { children: React.ReactNode }) {
  const setUser = useUserStore((state) => state.setUser)
  const { i18n } = useTranslation()
  const routerState = useRouterState()
  const pathname = routerState.location.pathname

  useEffect(() => {
    if (pathname === '/fr' || pathname.startsWith('/fr/')) {
      try {
        localStorage.setItem('soultype_user_lang', 'fr')
      } catch {}
      if (i18n.language !== 'fr') {
        void i18n.changeLanguage('fr')
      }
    } else if (pathname === '/en' || pathname.startsWith('/en/')) {
      try {
        localStorage.setItem('soultype_user_lang', 'en')
      } catch {}
      if (i18n.language !== 'en') {
        void i18n.changeLanguage('en')
      }
    } else {
      const targetLang = detectBrowserLanguage()
      if (i18n.language !== targetLang) {
        void i18n.changeLanguage(targetLang)
      }
    }
  }, [pathname, i18n])

  useEffect(() => {
    const fetchSession = async () => {
      try {
        const { data, error } = await authClient.getSession()
        if (data?.user) {
          setUser(data.user)
        } else if (!error && data === null) {
          setUser(null)
        }
      } catch {}
    }

    fetchSession()
  }, [setUser])

  return (
    <html lang={i18n.language || 'en'} suppressHydrationWarning>
      <head>
        <link rel="icon" type="image/png" href="/favicon.ico?v=5" />
        <link rel="manifest" href="/manifest.json" />

        <script dangerouslySetInnerHTML={{ __html: THEME_INIT_SCRIPT }} />
        <HeadContent />
      </head>
      <body className="font-sans antialiased wrap-anywhere selection:bg-[#e9c349]/20 bg-[#001809] dark text-[#c9ebd0]">
        {pathname !== '/' &&
          !pathname.startsWith('/fr') &&
          !pathname.startsWith('/en') && (
            <div
              aria-hidden="true"
              style={{
                height: 'max(14px, env(safe-area-inset-top, 0px))',
              }}
              className="pointer-events-none fixed inset-x-0 top-0 z-[9999] bg-[#001809] md:hidden"
            />
          )}
        {children}
        {['/dashboard', '/journal', '/profile', '/discover', '/subscription'].some(
          (route) => pathname === route || pathname.startsWith(`${route}/`),
        ) && <DashboardBottomNav />}

        <Toaster
          position="bottom-center"
          toastOptions={{
            classNames: {
              toast:
                'bg-[#032110] border border-white/10 text-[#c9ebd0] font-sans rounded-2xl shadow-xl backdrop-blur-xl flex items-center gap-3 px-4 py-3 w-full',
              title: 'text-[#c9ebd0] font-bold text-sm',
              description: 'text-[#c8c5d0]/70 text-xs',
              success: 'text-[#e9c349]',
              error: 'text-[#ffb4ab]',
            },
          }}
        />

        <Suspense fallback={null}>
          <LazyDevtools />
        </Suspense>

        <RegisterServiceWorker />
        <Scripts />
      </body>
    </html>
  )
}
