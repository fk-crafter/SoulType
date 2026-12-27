import { useRef, useState } from 'react'
import { useNavigate, useRouterState } from '@tanstack/react-router'
import { MessageSquare, BookMarked, User } from 'lucide-react'
import { useTranslation } from 'react-i18next'

function LotusIcon({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.9"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
    >
      <path d="M12 4.5C9.7 7.8 9.2 11.4 12 15.5C14.8 11.4 14.3 7.8 12 4.5Z" />
      <path d="M12 15.5C8.4 15.2 5.4 13.1 4.5 9.6C7.6 9.8 10.2 11.7 12 15.5Z" />
      <path d="M12 15.5C15.6 15.2 18.6 13.1 19.5 9.6C16.4 9.8 13.8 11.7 12 15.5Z" />
      <path d="M7.5 18.2C9.8 19.2 14.2 19.2 16.5 18.2" />
    </svg>
  )
}

export function DashboardBottomNav() {
  const { t } = useTranslation()
  const navigate = useNavigate()
  const pathname = useRouterState({ select: (s) => s.location.pathname })
  const trackRef = useRef<HTMLDivElement>(null)
  const [isDragging, setIsDragging] = useState(false)
  const [dragIndex, setDragIndex] = useState<number | null>(null)
  const [dragPercent, setDragPercent] = useState<number | null>(null)

  const navItems = [
    { to: '/dashboard', label: t('bottomNav.sanctuary'), icon: LotusIcon },
    { to: '/chat', label: t('bottomNav.chat'), icon: MessageSquare },
    { to: '/journal', label: t('bottomNav.journal'), icon: BookMarked },
    { to: '/profile', label: t('bottomNav.profile'), icon: User },
  ] as const

  const activeRouteIndex = Math.max(
    0,
    navItems.findIndex(
      (item) => pathname === item.to || pathname.startsWith(`${item.to}/`),
    ),
  )

  const displayIndex = dragIndex ?? activeRouteIndex
  const count = navItems.length
  const slotWidthPct = 100 / count
  const pillLeftPct =
    dragPercent !== null
      ? Math.max(
          0,
          Math.min(100 - slotWidthPct, dragPercent - slotWidthPct / 2),
        )
      : displayIndex * slotWidthPct

  const getPositionFromClientX = (clientX: number) => {
    const track = trackRef.current
    if (!track) return { pct: 0, idx: activeRouteIndex }
    const rect = track.getBoundingClientRect()
    const rawPct = ((clientX - rect.left) / rect.width) * 100
    const clampedPct = Math.max(0, Math.min(100, rawPct))
    const idx = Math.min(
      count - 1,
      Math.max(0, Math.floor((clampedPct / 100) * count)),
    )
    return { pct: clampedPct, idx }
  }

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    const { pct, idx } = getPositionFromClientX(e.clientX)
    if (idx !== activeRouteIndex) return
    e.currentTarget.setPointerCapture(e.pointerId)
    setIsDragging(true)
    setDragPercent(pct)
    setDragIndex(idx)
  }

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!isDragging) return
    const { pct, idx } = getPositionFromClientX(e.clientX)
    setDragPercent(pct)
    setDragIndex(idx)
  }

  const handlePointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!isDragging) return
    const { idx } = getPositionFromClientX(e.clientX)
    setIsDragging(false)
    setDragPercent(null)
    setDragIndex(null)
    const target = navItems[idx]
    if (target && target.to !== pathname) {
      void navigate({ to: target.to })
    }
  }

  return (
    <nav
      data-tour="bottom-nav"
      style={{
        paddingBottom: 'max(0.75rem, env(safe-area-inset-bottom, 0px))',
      }}
      className="fixed bottom-0 left-0 right-0 z-40 mx-auto flex w-full items-center justify-center px-4 pt-2 md:bottom-6 md:max-w-[420px] md:px-0 md:pb-0"
    >
      <svg className="pointer-events-none absolute h-0 w-0" aria-hidden="true">
        <defs>
          <filter
            id="liquid-glass-refract"
            x="-10%"
            y="-10%"
            width="120%"
            height="120%"
          >
            <feTurbulence
              type="fractalNoise"
              baseFrequency="0.012 0.025"
              numOctaves="2"
              seed="4"
              result="noise"
            />
            <feGaussianBlur in="noise" stdDeviation="1.5" result="softNoise" />
            <feDisplacementMap
              in="SourceGraphic"
              in2="softNoise"
              scale="6"
              xChannelSelector="R"
              yChannelSelector="G"
            />
          </filter>
        </defs>
      </svg>

      <div
        ref={trackRef}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerCancel={handlePointerUp}
        style={{
          backdropFilter: 'blur(28px) saturate(180%)',
          WebkitBackdropFilter: 'blur(28px) saturate(180%)',
          boxShadow:
            'inset 0 1px 0 rgba(255,255,255,0.22), inset 0 -1px 0 rgba(255,255,255,0.06), 0 16px 40px rgba(0,0,0,0.55)',
        }}
        className="relative grid w-full touch-none select-none grid-cols-4 items-center rounded-[2rem] border border-white/15 bg-[#061a0e]/65 p-1.5"
      >
        <div
          style={{
            width: `${slotWidthPct}%`,
            left: `${pillLeftPct}%`,
            transition: isDragging
              ? 'transform 180ms cubic-bezier(0.22, 1, 0.36, 1)'
              : 'left 420ms cubic-bezier(0.22, 1.18, 0.36, 1), transform 300ms cubic-bezier(0.22, 1, 0.36, 1)',
            transform: isDragging ? 'scale(1.09, 0.93)' : 'scale(1, 1)',
          }}
          className="pointer-events-none absolute inset-y-1.5 z-0 px-1"
        >
          <div
            style={{
              background:
                'linear-gradient(180deg, rgba(255,255,255,0.16) 0%, rgba(255,255,255,0.05) 45%, rgba(255,255,255,0.09) 100%)',
              backdropFilter: 'blur(20px) saturate(200%) brightness(1.18)',
              WebkitBackdropFilter:
                'blur(20px) saturate(200%) brightness(1.18)',
              boxShadow:
                'inset 0 1px 0.5px rgba(255,255,255,0.6), inset 0 -1px 1px rgba(255,255,255,0.14), inset 1px 0 0.5px rgba(255,255,255,0.25), inset -1px 0 0.5px rgba(255,255,255,0.15), 0 8px 24px rgba(0,0,0,0.35)',
              filter: 'url(#liquid-glass-refract)',
            }}
            className="h-full w-full rounded-[1.5rem]"
          />
        </div>

        {navItems.map((item, idx) => {
          const Icon = item.icon
          const isActive = displayIndex === idx

          return (
            <button
              key={item.to}
              type="button"
              onClick={() => void navigate({ to: item.to })}
              className={`relative z-10 flex cursor-pointer flex-col items-center justify-center gap-1 rounded-[1.5rem] py-2 transition-colors duration-200 ${
                isActive
                  ? 'text-[#e9c349]'
                  : 'text-[#c9ebd0]/70 hover:text-[#c9ebd0]'
              }`}
            >
              <Icon
                className={`h-5 w-5 transition-transform duration-200 ${
                  isActive
                    ? 'scale-105 drop-shadow-[0_0_8px_rgba(233,195,73,0.45)]'
                    : ''
                }`}
              />
              <span className="text-[11px] font-medium md:text-xs">
                {item.label}
              </span>
            </button>
          )
        })}
      </div>
    </nav>
  )
}
