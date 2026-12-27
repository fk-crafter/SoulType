import { Link } from '@tanstack/react-router'
import { Sprout, MessageSquare, BookMarked, User } from 'lucide-react'
import { useTranslation } from 'react-i18next'

export function DashboardBottomNav() {
  const { t } = useTranslation()

  const navItems = [
    { to: '/dashboard', label: t('bottomNav.sanctuary'), icon: Sprout },
    { to: '/chat', label: t('bottomNav.chat'), icon: MessageSquare },
    { to: '/journal', label: t('bottomNav.journal'), icon: BookMarked },
    { to: '/profile', label: t('bottomNav.profile'), icon: User },
  ]

  return (
    <nav
      data-tour="bottom-nav"
      className="fixed bottom-0 left-0 right-0 z-40 mx-auto flex h-20 w-full items-center justify-around border-t border-white/5 bg-[#0a2315]/95 px-3 pb-3 shadow-[0_-4px_24px_rgba(0,0,0,0.3)] backdrop-blur-2xl md:bottom-8 md:h-16 md:max-w-md md:rounded-[2rem] md:border md:border-white/10 md:px-4 md:pb-0"
    >
      {navItems.map((item) => {
        const Icon = item.icon
        return (
          <Link
            key={item.to}
            to={item.to}
            activeProps={{
              className: 'bg-[#c9ebd0]/10 text-[#e9c349]',
            }}
            inactiveProps={{
              className: 'text-[#c9ebd0]/70 hover:text-[#e9c349]/90',
            }}
            className="flex min-w-[72px] flex-col items-center justify-center gap-1 rounded-2xl px-3.5 py-1.5 transition-all duration-300 active:scale-95"
          >
            <Icon className="h-5 w-5" />
            <span className="text-[11px] font-medium md:text-xs">
              {item.label}
            </span>
          </Link>
        )
      })}
    </nav>
  )
}
