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
      ? Math.max(0, Math.min(100 - slotWidthPct, dragPercent - slotWidthPct / 2))
      : displayIndex * slotWidthPct

  const getPositionFromClientX = (clientX: number) => {
    const track = trackRef.current
    if (!track) return { pct: 0, idx: activeRouteIndex }
    const rect = track.getBoundingClientRect()
    const rawPct = ((clientX - rect.left) / rect.width) * 100
    const clampedPct = Math.max(0, Math.min(100, rawPct))
    const idx = Math.min(count - 1, Math.max(0, Math.floor((clampedPct / 100) * count)))
    return { pct: clampedPct, idx }
  }

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    e.currentTarget.setPointerCapture(e.pointerId)
    const { pct, idx } = getPositionFromClientX(e.clientX)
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
      className="fixed bottom-0 left-0 right-0 z-40 mx-auto flex w-full items-center justify-center border-t border-white/10 bg-[#081d11]/85 px-3 pt-2 shadow-[0_-8px_32px_rgba(0,0,0,0.45)] backdrop-blur-2xl md:bottom-7 md:max-w-md md:rounded-[2rem] md:border md:border-white/15 md:px-2.5 md:py-2"
    >
      <div
        ref={trackRef}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerCancel={handlePointerUp}
        className="relative grid w-full touch-none select-none grid-cols-4 items-center"
      >
        <div
          style={{
            width: `${slotWidthPct}%`,
            left: `${pillLeftPct}%`,
            transition: isDragging
              ? 'transform 180ms cubic-bezier(0.22, 1, 0.36, 1)'
              : 'left 380ms cubic-bezier(0.22, 1.15, 0.36, 1), transform 280ms cubic-bezier(0.22, 1, 0.36, 1)',
            transform: isDragging ? 'scale(1.06, 0.94)' : 'scale(1, 1)',
          }}
          className="pointer-events-none absolute inset-y-0.5 z-0 px-1"
        >
          <div className="relative h-full w-full overflow-hidden rounded-2xl border border-white/25 bg-linear-to-b from-white/[0.2] via-[#c9ebd0]/[0.09] to-white/[0.04] shadow-[inset_0_1px_1px_rgba(255,255,255,0.45),inset_0_-1px_2px_rgba(0,0,0,0.25),0_6px_18px_rgba(0,0,0,0.35)] backdrop-blur-xl">
            <div className="absolute inset-x-2 top-0.5 h-[42%] rounded-full bg-linear-to-b from-white/30 to-transparent blur-[1px]" />
          </div>
        </div>

        {navItems.map((item, idx) => {
          const Icon = item.icon
          const isActive = displayIndex === idx

          return (
            <button
              key={item.to}
              type="button"
              onClick={() => void navigate({ to: item.to })}
              className={`relative z-10 flex cursor-pointer flex-col items-center justify-center gap-1 rounded-2xl py-2 transition-colors duration-200 ${
                isActive
                  ? 'text-[#e9c349]'
                  : 'text-[#c9ebd0]/65 hover:text-[#c9ebd0]'
              }`}
            >
              <Icon
                className={`h-5 w-5 transition-transform duration-200 ${
                  isActive ? 'scale-105 drop-shadow-[0_0_8px_rgba(233,195,73,0.45)]' : ''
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
