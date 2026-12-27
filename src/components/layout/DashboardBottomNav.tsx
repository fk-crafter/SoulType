import { useEffect, useId, useRef, useState } from 'react'
import { useNavigate, useRouterState } from '@tanstack/react-router'
import { MessageSquare, BookMarked, User } from 'lucide-react'
import { useTranslation } from 'react-i18next'

let cachedCapsuleMapUrl = ''
let previousRouteIndex: number | null = null

function LotusIcon({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.85"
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

function getConvexCapsuleMapUrl(width = 200, height = 112): string {
  if (cachedCapsuleMapUrl) return cachedCapsuleMapUrl
  if (typeof document === 'undefined') return ''
  const canvas = document.createElement('canvas')
  canvas.width = width
  canvas.height = height
  const ctx = canvas.getContext('2d')
  if (!ctx) return ''

  const img = ctx.createImageData(width, height)
  const data = img.data
  const radius = height / 2
  const halfW = width / 2
  const halfH = height / 2
  const innerHalfW = Math.max(0, halfW - radius)
  const bezel = radius * 0.72

  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const px = x - halfW
      const py = y - halfH
      const qx = Math.max(0, Math.abs(px) - innerHalfW)
      const qy = Math.abs(py)
      const distFromSpine = Math.hypot(qx, qy)
      const distFromEdge = radius - distFromSpine

      let r = 128
      let g = 128

      if (distFromEdge > 0 && distFromEdge < bezel && distFromSpine > 0.001) {
        const t = 1 - distFromEdge / bezel
        const profile = Math.pow(t, 1.85)
        const dirX = (px >= 0 ? 1 : -1) * (qx / distFromSpine)
        const dirY = (py >= 0 ? 1 : -1) * (qy / distFromSpine)
        r = Math.round(128 - dirX * profile * 127)
        g = Math.round(128 - dirY * profile * 127)
      }

      const idx = (y * width + x) * 4
      data[idx] = Math.max(0, Math.min(255, r))
      data[idx + 1] = Math.max(0, Math.min(255, g))
      data[idx + 2] = 128
      data[idx + 3] = 255
    }
  }

  ctx.putImageData(img, 0, 0)
  cachedCapsuleMapUrl = canvas.toDataURL('image/png')
  return cachedCapsuleMapUrl
}

export function DashboardBottomNav() {
  const { t } = useTranslation()
  const navigate = useNavigate()
  const pathname = useRouterState({ select: (s) => s.location.pathname })
  const rawFilterId = useId().replace(/:/g, '')
  const lensFilterId = `ios-liquid-lens-${rawFilterId}`

  const navItems = [
    { to: '/dashboard', label: t('bottomNav.sanctuary'), icon: LotusIcon },
    { to: '/chat', label: t('bottomNav.chat'), icon: MessageSquare },
    { to: '/journal', label: t('bottomNav.journal'), icon: BookMarked },
    { to: '/profile', label: t('bottomNav.profile'), icon: User },
  ] as const

  const count = navItems.length
  const slotWidthPct = 100 / count

  const activeRouteIndex = Math.max(
    0,
    navItems.findIndex(
      (item) => pathname === item.to || pathname.startsWith(`${item.to}/`),
    ),
  )

  const trackRef = useRef<HTMLDivElement>(null)
  const [displacementUrl, setDisplacementUrl] = useState('')
  const [trackWidth, setTrackWidth] = useState(360)
  const [isDragging, setIsDragging] = useState(false)
  const [isFlightStretching, setIsFlightStretching] = useState(false)
  const [pillCenterPct, setPillCenterPct] = useState<number | null>(null)
  const [animatedIndex, setAnimatedIndex] = useState<number>(() =>
    previousRouteIndex !== null ? previousRouteIndex : activeRouteIndex,
  )
  const [velocityStretch, setVelocityStretch] = useState(0)

  const pointerStartRef = useRef<{
    pointerId: number
    startX: number
    offsetPct: number
  } | null>(null)
  const lastPointerRef = useRef<{ x: number; time: number } | null>(null)

  useEffect(() => {
    setDisplacementUrl(getConvexCapsuleMapUrl(200, 112))
  }, [])

  useEffect(() => {
    const el = trackRef.current
    if (!el) return
    const update = () => setTrackWidth(el.getBoundingClientRect().width)
    update()
    const ro = new ResizeObserver(update)
    ro.observe(el)
    return () => ro.disconnect()
  }, [])

  useEffect(() => {
    if (previousRouteIndex !== null && previousRouteIndex !== activeRouteIndex) {
      setIsFlightStretching(true)
      const raf = requestAnimationFrame(() => {
        setAnimatedIndex(activeRouteIndex)
      })
      const timer = setTimeout(() => {
        setIsFlightStretching(false)
      }, 260)
      previousRouteIndex = activeRouteIndex
      return () => {
        cancelAnimationFrame(raf)
        clearTimeout(timer)
      }
    }
    setAnimatedIndex(activeRouteIndex)
    previousRouteIndex = activeRouteIndex
  }, [activeRouteIndex])

  const restingCenterPct = (animatedIndex + 0.5) * slotWidthPct
  const currentCenterPct = pillCenterPct ?? restingCenterPct
  const clampedLeftPct = Math.max(
    0,
    Math.min(100 - slotWidthPct, currentCenterPct - slotWidthPct / 2),
  )

  const hoveredIndex = isDragging
    ? Math.min(
        count - 1,
        Math.max(0, Math.floor((currentCenterPct / 100) * count)),
      )
    : activeRouteIndex

  const getPctFromClientX = (clientX: number) => {
    const track = trackRef.current
    if (!track) return restingCenterPct
    const rect = track.getBoundingClientRect()
    return ((clientX - rect.left) / rect.width) * 100
  }

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    const rawPct = getPctFromClientX(e.clientX)
    const tappedIdx = Math.min(
      count - 1,
      Math.max(0, Math.floor((rawPct / 100) * count)),
    )
    if (tappedIdx !== activeRouteIndex) return

    const activeCenter = (activeRouteIndex + 0.5) * slotWidthPct
    pointerStartRef.current = {
      pointerId: e.pointerId,
      startX: e.clientX,
      offsetPct: rawPct - activeCenter,
    }
    lastPointerRef.current = { x: e.clientX, time: performance.now() }
  }

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const start = pointerStartRef.current
    if (!start) return

    if (!isDragging) {
      if (Math.abs(e.clientX - start.startX) < 6) return
      e.currentTarget.setPointerCapture(start.pointerId)
      setIsDragging(true)
    }

    const now = performance.now()
    const rawPct = getPctFromClientX(e.clientX) - start.offsetPct
    const minCenter = slotWidthPct / 2
    const maxCenter = 100 - slotWidthPct / 2
    const clampedCenter = Math.max(minCenter, Math.min(maxCenter, rawPct))

    if (lastPointerRef.current) {
      const dt = Math.max(8, now - lastPointerRef.current.time)
      const vx = Math.abs(e.clientX - lastPointerRef.current.x) / dt
      setVelocityStretch(Math.min(0.14, vx * 0.085))
    }
    lastPointerRef.current = { x: e.clientX, time: now }
    setPillCenterPct(clampedCenter)
  }

  const finishDrag = () => {
    pointerStartRef.current = null
    lastPointerRef.current = null

    if (!isDragging) return

    const targetIdx = hoveredIndex
    previousRouteIndex = targetIdx
    setAnimatedIndex(targetIdx)
    setIsDragging(false)
    setPillCenterPct(null)
    setVelocityStretch(0)

    const target = navItems[targetIdx]
    if (target && target.to !== pathname) {
      void navigate({ to: target.to })
    }
  }

  const pillWidthPx = (trackWidth * slotWidthPct) / 100
  const pillLeftPx = (trackWidth * clampedLeftPct) / 100

  const scaleX = isDragging
    ? 1.11 + velocityStretch
    : isFlightStretching
      ? 1.07
      : 1
  const scaleY = isDragging
    ? 1.12 - velocityStretch * 0.4
    : isFlightStretching
      ? 0.95
      : 1

  return (
    <nav
      data-tour="bottom-nav"
      style={{
        paddingBottom: 'max(0.75rem, env(safe-area-inset-bottom, 0px))',
      }}
      className="fixed bottom-0 left-0 right-0 z-40 mx-auto flex w-full max-w-[400px] items-center justify-center px-4 pt-2 md:bottom-6 md:px-0 md:pb-0"
    >
      {displacementUrl && (
        <svg
          className="pointer-events-none absolute h-0 w-0"
          aria-hidden="true"
        >
          <defs>
            <filter
              id={lensFilterId}
              x="0%"
              y="0%"
              width="100%"
              height="100%"
              colorInterpolationFilters="sRGB"
            >
              <feImage
                href={displacementUrl}
                x="0"
                y="0"
                width="100%"
                height="100%"
                preserveAspectRatio="none"
                result="lensMap"
              />
              <feDisplacementMap
                in="SourceGraphic"
                in2="lensMap"
                scale={isDragging ? 26 : 14}
                xChannelSelector="R"
                yChannelSelector="G"
              />
            </filter>
          </defs>
        </svg>
      )}

      <div
        style={{
          backdropFilter: 'blur(32px) saturate(180%)',
          WebkitBackdropFilter: 'blur(32px) saturate(180%)',
          background:
            'linear-gradient(180deg, rgba(16, 38, 25, 0.72) 0%, rgba(5, 19, 11, 0.82) 100%)',
          boxShadow:
            '0 18px 42px -8px rgba(0, 0, 0, 0.65), 0 4px 12px rgba(0, 0, 0, 0.35), inset 0 1px 0 rgba(255, 255, 255, 0.16), inset 0 -0.5px 0 rgba(255, 255, 255, 0.05)',
        }}
        className="relative w-full rounded-full p-1"
      >
        <div
          ref={trackRef}
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={finishDrag}
          onPointerCancel={finishDrag}
          className="relative grid w-full touch-none select-none grid-cols-4 items-center"
        >
          {navItems.map((item, idx) => {
            const Icon = item.icon
            const isSelected = hoveredIndex === idx

            return (
              <button
                key={item.to}
                type="button"
                onClick={() => {
                  if (!isDragging && item.to !== pathname) {
                    void navigate({ to: item.to })
                  }
                }}
                className={`relative z-10 flex cursor-pointer flex-col items-center justify-center gap-0.5 rounded-full py-2 transition-all duration-300 ${
                  isDragging && isSelected
                    ? 'opacity-0'
                    : isSelected
                      ? 'text-[#e9c349]'
                      : 'text-[#c9ebd0]/65 hover:text-[#c9ebd0]/90'
                }`}
              >
                <Icon className="h-[20px] w-[20px]" />
                <span className="text-[10.5px] font-medium tracking-tight">
                  {item.label}
                </span>
              </button>
            )
          })}

          <div
            style={{
              width: `${slotWidthPct}%`,
              left: `${clampedLeftPct}%`,
              zIndex: isDragging ? 30 : 5,
              transition: isDragging
                ? 'transform 220ms cubic-bezier(0.22, 1, 0.36, 1)'
                : 'left 500ms cubic-bezier(0.22, 1.08, 0.32, 1), transform 420ms cubic-bezier(0.22, 1.15, 0.36, 1)',
              transform: `scale(${scaleX}, ${scaleY})`,
            }}
            className="pointer-events-none absolute inset-y-0 will-change-transform"
          >
            <div
              style={{
                backdropFilter: displacementUrl
                  ? `url(#${lensFilterId}) blur(${isDragging ? '1.5px' : '8px'}) saturate(200%) brightness(${isDragging ? '1.18' : '1.1'})`
                  : `blur(${isDragging ? '4px' : '12px'}) saturate(190%) brightness(1.12)`,
                WebkitBackdropFilter: `blur(${isDragging ? '3px' : '12px'}) saturate(200%) brightness(${isDragging ? '1.18' : '1.1'})`,
                background: isDragging
                  ? 'radial-gradient(120% 100% at 50% 0%, rgba(255,255,255,0.22) 0%, rgba(255,255,255,0.04) 52%, rgba(233,195,73,0.08) 100%)'
                  : 'linear-gradient(180deg, rgba(255,255,255,0.13) 0%, rgba(255,255,255,0.05) 100%)',
                boxShadow: isDragging
                  ? '0 14px 30px -4px rgba(0, 0, 0, 0.55), 0 0 20px rgba(255, 255, 255, 0.08), inset 0 1.5px 2px rgba(255, 255, 255, 0.65), inset 0 -1.5px 3px rgba(255, 255, 255, 0.22)'
                  : '0 4px 14px rgba(0, 0, 0, 0.28), inset 0 1px 0.5px rgba(255, 255, 255, 0.38), inset 0 -0.5px 0.5px rgba(255, 255, 255, 0.12)',
              }}
              className="relative h-full w-full overflow-hidden rounded-full transition-[background,box-shadow] duration-300"
            >
              <div
                style={{
                  padding: '1px',
                  background: isDragging
                    ? 'linear-gradient(135deg, rgba(255,255,255,0.85) 0%, rgba(255,255,255,0.1) 38%, rgba(255,255,255,0.06) 62%, rgba(255,255,255,0.55) 100%)'
                    : 'linear-gradient(135deg, rgba(255,255,255,0.45) 0%, rgba(255,255,255,0.06) 42%, rgba(255,255,255,0.04) 65%, rgba(255,255,255,0.24) 100%)',
                  WebkitMask:
                    'linear-gradient(#fff 0 0) content-box, linear-gradient(#fff 0 0)',
                  WebkitMaskComposite: 'xor',
                  maskComposite: 'exclude',
                }}
                className="pointer-events-none absolute inset-0 rounded-full transition-all duration-300"
              />

              {isDragging && trackWidth > 0 && (
                <div
                  style={{
                    width: `${trackWidth}px`,
                    transform: `translateX(${-pillLeftPx}px)`,
                  }}
                  className="pointer-events-none absolute inset-y-0 left-0 grid grid-cols-4 items-center"
                >
                  {navItems.map((item, idx) => {
                    const Icon = item.icon
                    const itemCenterPx = ((idx + 0.5) / count) * trackWidth
                    const lensCenterPx = pillLeftPx + pillWidthPx / 2
                    const distNorm = Math.min(
                      1,
                      Math.abs(itemCenterPx - lensCenterPx) /
                        (pillWidthPx * 0.75),
                    )
                    const mag = 1 + (1 - distNorm) * 0.16

                    return (
                      <div
                        key={`lens-${item.to}`}
                        style={{ transform: `scale(${mag})` }}
                        className={`flex flex-col items-center justify-center gap-0.5 py-2 ${
                          hoveredIndex === idx
                            ? 'text-[#f6d773] drop-shadow-[0_0_10px_rgba(233,195,73,0.55)]'
                            : 'text-white'
                        }`}
                      >
                        <Icon className="h-[20px] w-[20px]" />
                        <span className="text-[10.5px] font-semibold tracking-tight">
                          {item.label}
                        </span>
                      </div>
                    )
                  })}
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </nav>
  )
}
