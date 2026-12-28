import { useEffect, useId, useRef, useState } from 'react'
import { useNavigate, useRouterState } from '@tanstack/react-router'
import { motion, useMotionValue, useSpring } from 'motion/react'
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

function getConvexCapsuleMapUrl(width = 220, height = 128): string {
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
  const bezel = radius * 0.58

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
        const profile = Math.pow(t, 2.15)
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
  const lensFilterId = `ios-chromatic-lens-${rawFilterId}`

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
  const dragPauseTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null)
  const bounceTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null)

  const [displacementUrl, setDisplacementUrl] = useState('')
  const [trackWidth, setTrackWidth] = useState(368)
  const [isPressed, setIsPressed] = useState(false)
  const [isDragging, setIsDragging] = useState(false)
  const [hoveredIndex, setHoveredIndex] = useState(activeRouteIndex)
  const [pendingIndex, setPendingIndex] = useState<number | null>(null)

  const pillWidthPx = trackWidth / count
  const visualTargetIndex = pendingIndex ?? activeRouteIndex

  const pillTargetX = useMotionValue(activeRouteIndex * pillWidthPx)
  const pillX = useSpring(pillTargetX, {
    stiffness: 235,
    damping: 21,
    mass: 0.92,
  })
  const pillScaleX = useSpring(1, { stiffness: 410, damping: 12.5, mass: 0.74 })
  const pillScaleY = useSpring(1, { stiffness: 410, damping: 12.5, mass: 0.74 })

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
    setDisplacementUrl(getConvexCapsuleMapUrl(220, 128))
    return () => {
      if (dragPauseTimerRef.current) clearTimeout(dragPauseTimerRef.current)
      if (bounceTimerRef.current) clearTimeout(bounceTimerRef.current)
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
        const initialX = (w / count) * visualTargetIndex
        pillTargetX.set(initialX)
        pillX.jump(initialX)
      }
    }
    update()
    const ro = new ResizeObserver(update)
    ro.observe(el)
    return () => ro.disconnect()
  }, [count, pillTargetX, pillX, visualTargetIndex])

  useEffect(() => {
    setPendingIndex(null)
    setHoveredIndex(activeRouteIndex)
  }, [pathname, activeRouteIndex])

  useEffect(() => {
    if (isDragging || trackWidth <= 0) return
    const targetX = visualTargetIndex * (trackWidth / count)
    const dist = Math.abs(visualTargetIndex - prevIndexRef.current)
    prevIndexRef.current = visualTargetIndex

    pillTargetX.set(targetX)

    if (dist > 0) {
      const boost = Math.min(0.2, 0.09 + dist * 0.035)
      pillScaleX.set(1 + boost)
      pillScaleY.set(1 - boost * 0.42)
      const timer = setTimeout(() => {
        pillScaleX.set(0.95)
        pillScaleY.set(1.05)
        bounceTimerRef.current = setTimeout(() => {
          pillScaleX.set(1)
          pillScaleY.set(1)
        }, 105)
      }, 190)
      return () => clearTimeout(timer)
    }
  }, [
    visualTargetIndex,
    trackWidth,
    count,
    isDragging,
    pillTargetX,
    pillScaleX,
    pillScaleY,
  ])

  const triggerActiveTapBounce = () => {
    if (bounceTimerRef.current) clearTimeout(bounceTimerRef.current)
    pillScaleX.set(1.16)
    pillScaleY.set(1.22)
    bounceTimerRef.current = setTimeout(() => {
      pillScaleX.set(1)
      pillScaleY.set(1)
    }, 110)
  }

  const handleTabClick = (idx: number) => {
    if (isDragging) return
    const target = navItems[idx]
    if (!target) return

    if (target.to === pathname) {
      triggerActiveTapBounce()
      return
    }

    setPendingIndex(idx)
    setHoveredIndex(idx)

    if (target.to === '/chat') {
      setTimeout(() => {
        void navigate({ to: target.to })
      }, 280)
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

    if (bounceTimerRef.current) clearTimeout(bounceTimerRef.current)

    setIsPressed(true)
    pillScaleX.set(1.15)
    pillScaleY.set(1.24)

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
      if (Math.abs(dx) < 5) return
      e.currentTarget.setPointerCapture(start.pointerId)
      setIsDragging(true)
    }

    const maxLeft = trackWidth - pillWidthPx
    const rawX = start.startPillX + dx
    let nextX = rawX
    if (rawX < 0) {
      nextX = rawX * 0.22
    } else if (rawX > maxLeft) {
      nextX = maxLeft + (rawX - maxLeft) * 0.22
    }
    pillTargetX.set(nextX)

    const clampedCenter =
      Math.max(0, Math.min(maxLeft, nextX)) + pillWidthPx / 2
    const nextIdx = Math.min(
      count - 1,
      Math.max(0, Math.floor((clampedCenter / trackWidth) * count)),
    )
    const crossedSlot = nextIdx !== hoveredIndex
    if (crossedSlot) {
      setHoveredIndex(nextIdx)
    }

    const now = performance.now()
    if (lastPointerRef.current) {
      const dt = Math.max(8, now - lastPointerRef.current.time)
      const signedVx = ((e.clientX - lastPointerRef.current.x) / dt) * 1000
      const absVx = Math.abs(signedVx) / 1000
      const stretch = Math.min(0.2, absVx * 0.1 + (crossedSlot ? 0.06 : 0))

      pillScaleX.set(1.15 + stretch)
      pillScaleY.set(Math.max(0.96, 1.24 - stretch * 0.6))

      lastPointerRef.current = {
        x: e.clientX,
        time: now,
        velocityPxPerSec: signedVx,
      }
    }

    if (dragPauseTimerRef.current) clearTimeout(dragPauseTimerRef.current)
    dragPauseTimerRef.current = setTimeout(() => {
      pillScaleX.set(1.15)
      pillScaleY.set(1.24)
    }, 65)
  }

  const finishDrag = () => {
    const releaseVelocity = lastPointerRef.current?.velocityPxPerSec ?? 0
    pointerStartRef.current = null
    lastPointerRef.current = null
    if (dragPauseTimerRef.current) clearTimeout(dragPauseTimerRef.current)

    if (!isDragging) {
      if (isPressed) {
        setIsPressed(false)
        pillScaleX.set(0.95)
        pillScaleY.set(0.95)
        bounceTimerRef.current = setTimeout(() => {
          pillScaleX.set(1)
          pillScaleY.set(1)
        }, 75)
      }
      return
    }

    const projectedCenter =
      pillX.get() + pillWidthPx / 2 + releaseVelocity * 0.045
    const targetIdx = Math.min(
      count - 1,
      Math.max(0, Math.floor((projectedCenter / trackWidth) * count)),
    )
    const targetX = targetIdx * pillWidthPx

    setIsPressed(false)
    setIsDragging(false)
    setPendingIndex(targetIdx)
    setHoveredIndex(targetIdx)
    prevIndexRef.current = targetIdx

    pillTargetX.set(targetX)
    pillScaleX.set(0.94)
    pillScaleY.set(1.06)
    bounceTimerRef.current = setTimeout(() => {
      pillScaleX.set(1)
      pillScaleY.set(1)
    }, 95)

    const target = navItems[targetIdx]
    if (target && target.to !== pathname) {
      if (target.to === '/chat') {
        setTimeout(() => {
          void navigate({ to: target.to })
        }, 280)
      } else {
        void navigate({ to: target.to })
      }
    }
  }

  const displayedSelectedIdx = isDragging ? hoveredIndex : visualTargetIndex
  const isGlassActive = isDragging || isPressed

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
              x="-10%"
              y="-10%"
              width="120%"
              height="120%"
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
                scale="42"
                xChannelSelector="R"
                yChannelSelector="G"
                result="dispR"
              />
              <feColorMatrix
                in="dispR"
                type="matrix"
                values="1 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 1 0"
                result="chR"
              />
              <feDisplacementMap
                in="SourceGraphic"
                in2="lensMap"
                scale="31"
                xChannelSelector="R"
                yChannelSelector="G"
                result="dispG"
              />
              <feColorMatrix
                in="dispG"
                type="matrix"
                values="0 0 0 0 0  0 1 0 0 0  0 0 0 0 0  0 0 0 1 0"
                result="chG"
              />
              <feDisplacementMap
                in="SourceGraphic"
                in2="lensMap"
                scale="20"
                xChannelSelector="R"
                yChannelSelector="G"
                result="dispB"
              />
              <feColorMatrix
                in="dispB"
                type="matrix"
                values="0 0 0 0 0  0 0 0 0 0  0 0 1 0 0  0 0 0 1 0"
                result="chB"
              />
              <feBlend in="chR" in2="chG" mode="screen" result="rg" />
              <feBlend in="rg" in2="chB" mode="screen" />
            </filter>
          </defs>
        </svg>
      )}

      <div
        style={{
          backdropFilter: 'blur(30px) saturate(180%)',
          WebkitBackdropFilter: 'blur(30px) saturate(180%)',
          background:
            'linear-gradient(180deg, rgba(20, 42, 29, 0.78) 0%, rgba(7, 22, 13, 0.88) 100%)',
          boxShadow:
            '0 18px 42px -8px rgba(0, 0, 0, 0.7), 0 4px 12px rgba(0, 0, 0, 0.4), inset 0 1px 0 rgba(255, 255, 255, 0.14), inset 0 -0.5px 0 rgba(255, 255, 255, 0.05)',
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
          <motion.div
            style={{
              width: `${100 / count}%`,
              x: pillX,
              scaleX: pillScaleX,
              scaleY: pillScaleY,
              zIndex: isGlassActive ? 30 : 0,
            }}
            className="pointer-events-none absolute inset-y-0 left-0 will-change-transform"
          >
            <div
              style={{
                background: 'rgba(0, 10, 4, 0.54)',
                boxShadow:
                  'inset 0 1px 1px rgba(0, 0, 0, 0.45), inset 0 -0.5px 0 rgba(255, 255, 255, 0.09)',
              }}
              className={`absolute inset-0 rounded-full transition-opacity duration-200 ease-out ${
                isGlassActive ? 'opacity-0' : 'opacity-100'
              }`}
            />

            <div
              style={{
                backdropFilter:
                  isGlassActive && displacementUrl
                    ? `url(#${lensFilterId}) saturate(145%) contrast(106%)`
                    : 'none',
                WebkitBackdropFilter: isGlassActive
                  ? 'saturate(140%) contrast(105%)'
                  : 'none',
                background:
                  'radial-gradient(84% 88% at 50% 50%, rgba(255,255,255,0) 64%, rgba(255,255,255,0.07) 88%, rgba(255,255,255,0.22) 100%)',
                boxShadow:
                  '0 14px 32px rgba(0, 0, 0, 0.55), 0 0 0 0.75px rgba(0, 0, 0, 0.65), inset 0 1.5px 1px rgba(255, 255, 255, 0.78), inset 0 -1.5px 1px rgba(255, 255, 255, 0.45)',
              }}
              className={`relative h-full w-full overflow-hidden rounded-full transition-opacity duration-200 ease-out ${
                isGlassActive ? 'opacity-100' : 'opacity-0'
              }`}
            >
              <div
                style={{
                  padding: '2.2px',
                  background:
                    'conic-gradient(from 35deg, rgba(0,240,255,0.58), rgba(255,255,255,0.88), rgba(255,145,40,0.62), rgba(80,255,150,0.45), rgba(255,255,255,0.85), rgba(255,85,55,0.58), rgba(0,240,255,0.58))',
                  WebkitMask:
                    'linear-gradient(#fff 0 0) content-box, linear-gradient(#fff 0 0)',
                  WebkitMaskComposite: 'xor',
                  maskComposite: 'exclude',
                  filter: 'blur(0.5px)',
                }}
                className="pointer-events-none absolute inset-0 rounded-full opacity-90"
              />
            </div>
          </motion.div>

          {navItems.map((item, idx) => {
            const Icon = item.icon
            const isSelected = displayedSelectedIdx === idx

            return (
              <button
                key={item.to}
                type="button"
                onClick={() => handleTabClick(idx)}
                className={`relative z-10 flex cursor-pointer flex-col items-center justify-center gap-0.5 rounded-full py-2 transition-[color,transform] duration-150 ease-out ${
                  isSelected
                    ? isGlassActive
                      ? 'scale-108 text-[#f6d773]'
                      : 'scale-100 text-[#e9c349]'
                    : 'scale-100 text-[#c9ebd0]/70 hover:text-[#c9ebd0]'
                }`}
              >
                <Icon
                  className={`h-[20px] w-[20px] ${
                    isSelected
                      ? 'drop-shadow-[0_0_8px_rgba(233,195,73,0.4)]'
                      : ''
                  }`}
                />
                <span className="text-[10.5px] font-medium tracking-tight">
                  {item.label}
                </span>
              </button>
            )
          })}
        </div>
      </div>
    </nav>
  )
}
