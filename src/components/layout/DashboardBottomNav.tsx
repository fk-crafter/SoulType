import { useEffect, useId, useRef, useState } from 'react'
import { useNavigate, useRouterState } from '@tanstack/react-router'
import { animate, motion, useMotionValue, useSpring, useTransform } from 'motion/react'
import { MessageSquare, BookMarked, User } from 'lucide-react'
import { useTranslation } from 'react-i18next'

let cachedCapsuleMapUrl = ''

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
  const matchedIndex = navItems.findIndex(
    (item) => pathname === item.to || pathname.startsWith(`${item.to}/`),
  )
  const activeRouteIndex =
    matchedIndex !== -1
      ? matchedIndex
      : pathname === '/discover' || pathname === '/subscription'
        ? 3
        : 0

  const trackRef = useRef<HTMLDivElement>(null)
  const hasMeasuredRef = useRef(false)
  const prevIndexRef = useRef(activeRouteIndex)
  const settleTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null)
  const xAnimRef = useRef<ReturnType<typeof animate> | null>(null)

  const [displacementUrl, setDisplacementUrl] = useState('')
  const [trackWidth, setTrackWidth] = useState(368)
  const [isDragging, setIsDragging] = useState(false)
  const [isSettling, setIsSettling] = useState(false)
  const [hoveredIndex, setHoveredIndex] = useState(activeRouteIndex)
  const [pendingIndex, setPendingIndex] = useState<number | null>(null)

  const pillWidthPx = trackWidth / count
  const visualTargetIndex = pendingIndex ?? activeRouteIndex

  const pillX = useMotionValue(activeRouteIndex * pillWidthPx)
  const pillScaleX = useSpring(1, { stiffness: 210, damping: 23, mass: 0.85 })
  const pillScaleY = useSpring(1, { stiffness: 210, damping: 23, mass: 0.85 })
  const innerCounterX = useTransform(pillX, (x) => -x)

  const pointerStartRef = useRef<{
    pointerId: number
    startX: number
    startPillX: number
  } | null>(null)
  const lastPointerRef = useRef<{
    x: number
    time: number
    velocityPxPerSec: number
  } | null>(null)

  useEffect(() => {
    setDisplacementUrl(getConvexCapsuleMapUrl(200, 112))
    return () => {
      if (settleTimerRef.current) clearTimeout(settleTimerRef.current)
      xAnimRef.current?.stop()
    }
  }, [])

  useEffect(() => {
    const el = trackRef.current
    if (!el) return
    const update = () => {
      const w = el.getBoundingClientRect().width
      if (w <= 0) return
      setTrackWidth(w)
      if (!hasMeasuredRef.current) {
        hasMeasuredRef.current = true
        pillX.set((w / count) * visualTargetIndex)
      }
    }
    update()
    const ro = new ResizeObserver(update)
    ro.observe(el)
    return () => ro.disconnect()
  }, [count, pillX, visualTargetIndex])

  useEffect(() => {
    setPendingIndex(null)
    if (!isDragging) {
      setHoveredIndex(activeRouteIndex)
    }
  }, [pathname, activeRouteIndex, isDragging])

  useEffect(() => {
    if (isDragging || isSettling || trackWidth <= 0) return
    const targetX = visualTargetIndex * (trackWidth / count)
    const dist = Math.abs(visualTargetIndex - prevIndexRef.current)
    prevIndexRef.current = visualTargetIndex

    xAnimRef.current?.stop()
    xAnimRef.current = animate(pillX, targetX, {
      type: 'spring',
      stiffness: 250,
      damping: 26,
      mass: 0.9,
    })

    if (dist > 0) {
      const boost = Math.min(0.13, 0.05 + dist * 0.03)
      pillScaleX.set(1 + boost)
      pillScaleY.set(1 - boost * 0.42)
      const timer = setTimeout(() => {
        pillScaleX.set(1)
        pillScaleY.set(1)
      }, 180)
      return () => clearTimeout(timer)
    }
  }, [
    visualTargetIndex,
    trackWidth,
    count,
    isDragging,
    isSettling,
    pillX,
    pillScaleX,
    pillScaleY,
  ])

  const handleTabClick = (idx: number) => {
    if (isDragging) return
    const target = navItems[idx]
    if (!target || target.to === pathname) return

    setPendingIndex(idx)
    setHoveredIndex(idx)

    if (target.to === '/chat') {
      setTimeout(() => {
        void navigate({ to: target.to })
      }, 210)
    } else {
      void navigate({ to: target.to })
    }
  }

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    const track = trackRef.current
    if (!track) return
    const rect = track.getBoundingClientRect()
    const relX = e.clientX - rect.left
    const tappedIdx = Math.min(
      count - 1,
      Math.max(0, Math.floor((relX / rect.width) * count)),
    )
    if (tappedIdx !== visualTargetIndex) return

    xAnimRef.current?.stop()
    if (settleTimerRef.current) clearTimeout(settleTimerRef.current)

    pointerStartRef.current = {
      pointerId: e.pointerId,
      startX: e.clientX,
      startPillX: pillX.get(),
    }
    lastPointerRef.current = {
      x: e.clientX,
      time: performance.now(),
      velocityPxPerSec: 0,
    }
  }

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const start = pointerStartRef.current
    if (!start || trackWidth <= 0) return

    const dx = e.clientX - start.startX
    if (!isDragging) {
      if (Math.abs(dx) < 6) return
      e.currentTarget.setPointerCapture(start.pointerId)
      setIsSettling(false)
      setIsDragging(true)
      pillScaleX.set(1.1)
      pillScaleY.set(1.1)
    }

    const maxLeft = trackWidth - pillWidthPx
    const nextX = Math.max(0, Math.min(maxLeft, start.startPillX + dx))
    pillX.set(nextX)

    const centerPx = nextX + pillWidthPx / 2
    const nextIdx = Math.min(
      count - 1,
      Math.max(0, Math.floor((centerPx / trackWidth) * count)),
    )
    if (nextIdx !== hoveredIndex) {
      setHoveredIndex(nextIdx)
    }

    const now = performance.now()
    if (lastPointerRef.current) {
      const dt = Math.max(8, now - lastPointerRef.current.time)
      const signedVx = ((e.clientX - lastPointerRef.current.x) / dt) * 1000
      const absVx = Math.abs(signedVx) / 1000
      const stretch = Math.min(0.13, absVx * 0.075)
      pillScaleX.set(1.1 + stretch)
      pillScaleY.set(1.1 - stretch * 0.4)
      lastPointerRef.current = {
        x: e.clientX,
        time: now,
        velocityPxPerSec: signedVx,
      }
    }
  }

  const finishDrag = () => {
    const releaseVelocity = lastPointerRef.current?.velocityPxPerSec ?? 0
    pointerStartRef.current = null
    lastPointerRef.current = null

    if (!isDragging) return

    const projectedCenter =
      pillX.get() + pillWidthPx / 2 + releaseVelocity * 0.045
    const targetIdx = Math.min(
      count - 1,
      Math.max(0, Math.floor((projectedCenter / trackWidth) * count)),
    )
    const targetX = targetIdx * pillWidthPx

    setIsDragging(false)
    setIsSettling(true)
    setPendingIndex(targetIdx)
    setHoveredIndex(targetIdx)
    prevIndexRef.current = targetIdx

    xAnimRef.current?.stop()
    xAnimRef.current = animate(pillX, targetX, {
      type: 'spring',
      stiffness: 220,
      damping: 25,
      mass: 0.9,
      velocity: Math.max(-900, Math.min(900, releaseVelocity * 0.65)),
    })

    pillScaleX.set(1)
    pillScaleY.set(1)

    if (settleTimerRef.current) clearTimeout(settleTimerRef.current)
    settleTimerRef.current = setTimeout(() => {
      setIsSettling(false)
    }, 360)

    const target = navItems[targetIdx]
    if (target && target.to !== pathname) {
      if (target.to === '/chat') {
        setTimeout(() => {
          void navigate({ to: target.to })
        }, 220)
      } else {
        void navigate({ to: target.to })
      }
    }
  }

  const displayedSelectedIdx = isDragging ? hoveredIndex : visualTargetIndex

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
                scale="20"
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
            const isSelected = displayedSelectedIdx === idx

            return (
              <button
                key={item.to}
                type="button"
                onClick={() => handleTabClick(idx)}
                className={`relative z-10 flex cursor-pointer flex-col items-center justify-center gap-0.5 rounded-full py-2 transition-[color,opacity] duration-300 ease-out ${
                  isDragging && isSelected
                    ? 'opacity-0'
                    : isSelected
                      ? 'opacity-100 text-[#e9c349]'
                      : 'opacity-100 text-[#c9ebd0]/65 hover:text-[#c9ebd0]/90'
                }`}
              >
                <Icon className="h-[20px] w-[20px]" />
                <span className="text-[10.5px] font-medium tracking-tight">
                  {item.label}
                </span>
              </button>
            )
          })}

          <motion.div
            style={{
              width: `${100 / count}%`,
              x: pillX,
              scaleX: pillScaleX,
              scaleY: pillScaleY,
              zIndex: isDragging || isSettling ? 30 : 5,
            }}
            className="pointer-events-none absolute inset-y-0 left-0 will-change-transform"
          >
            <div
              style={{
                backdropFilter: displacementUrl
                  ? `url(#${lensFilterId}) blur(${isDragging ? '2px' : '8px'}) saturate(200%) brightness(${isDragging ? '1.16' : '1.1'})`
                  : `blur(${isDragging ? '4px' : '10px'}) saturate(190%) brightness(1.12)`,
                WebkitBackdropFilter: `blur(${isDragging ? '3px' : '10px'}) saturate(200%) brightness(${isDragging ? '1.16' : '1.1'})`,
                background: isDragging
                  ? 'radial-gradient(120% 100% at 50% 0%, rgba(255,255,255,0.2) 0%, rgba(255,255,255,0.04) 52%, rgba(233,195,73,0.08) 100%)'
                  : 'linear-gradient(180deg, rgba(255,255,255,0.13) 0%, rgba(255,255,255,0.05) 100%)',
                boxShadow: isDragging
                  ? '0 14px 30px -4px rgba(0, 0, 0, 0.55), 0 0 20px rgba(255, 255, 255, 0.08), inset 0 1.5px 2px rgba(255, 255, 255, 0.65), inset 0 -1.5px 3px rgba(255, 255, 255, 0.22)'
                  : '0 4px 14px rgba(0, 0, 0, 0.28), inset 0 1px 0.5px rgba(255, 255, 255, 0.38), inset 0 -0.5px 0.5px rgba(255, 255, 255, 0.12)',
              }}
              className="relative h-full w-full overflow-hidden rounded-full transition-all duration-350 ease-out"
            >
              <div
                style={{
                  padding: '1px',
                  background: isDragging
                    ? 'linear-gradient(135deg, rgba(255,255,255,0.82) 0%, rgba(255,255,255,0.1) 38%, rgba(255,255,255,0.06) 62%, rgba(255,255,255,0.52) 100%)'
                    : 'linear-gradient(135deg, rgba(255,255,255,0.45) 0%, rgba(255,255,255,0.06) 42%, rgba(255,255,255,0.04) 65%, rgba(255,255,255,0.24) 100%)',
                  WebkitMask:
                    'linear-gradient(#fff 0 0) content-box, linear-gradient(#fff 0 0)',
                  WebkitMaskComposite: 'xor',
                  maskComposite: 'exclude',
                }}
                className="pointer-events-none absolute inset-0 rounded-full transition-all duration-350 ease-out"
              />

              {trackWidth > 0 && (
                <motion.div
                  style={{
                    width: `${trackWidth}px`,
                    x: innerCounterX,
                  }}
                  className={`pointer-events-none absolute inset-y-0 left-0 grid grid-cols-4 items-center transition-opacity duration-300 ease-out will-change-transform ${
                    isDragging ? 'opacity-100' : 'opacity-0'
                  }`}
                >
                  {navItems.map((item, idx) => {
                    const Icon = item.icon
                    const isHovered = hoveredIndex === idx

                    return (
                      <div
                        key={`lens-${item.to}`}
                        style={{
                          transform: isHovered ? 'scale(1.13)' : 'scale(1.02)',
                        }}
                        className={`flex flex-col items-center justify-center gap-0.5 py-2 transition-transform duration-200 ease-out ${
                          isHovered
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
                </motion.div>
              )}
            </div>
          </motion.div>
        </div>
      </div>
    </nav>
  )
}
