import { useEffect, useRef } from 'react'
import { Link } from '@tanstack/react-router'
import gsap from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import { useTranslation } from 'react-i18next'

gsap.registerPlugin(ScrollTrigger)

const ARCHETYPES_ROW_1 = [
  'INTJ',
  'INFJ',
  'ENFP',
  'ENTJ',
  'INFP',
  'ENTP',
  'ISTJ',
  'ISFP',
]

const ARCHETYPES_ROW_2 = [
  { code: 'INTJ', en: 'The Architect', fr: "L'Architecte", color: '#e9c349' },
  { code: 'INFJ', en: 'The Advocate', fr: "L'Avocat", color: '#c9ebd0' },
  { code: 'ENFP', en: 'The Campaigner', fr: "L'Inspirateur", color: '#c5c0fe' },
  { code: 'ENTJ', en: 'The Commander', fr: 'Le Commandant', color: '#e9c349' },
  { code: 'INFP', en: 'The Mediator', fr: 'Le Médiateur', color: '#c9ebd0' },
  { code: 'ENTP', en: 'The Debater', fr: 'Le Débatteur', color: '#c5c0fe' },
  { code: 'ISFJ', en: 'The Defender', fr: 'Le Défenseur', color: '#ffb4ab' },
  { code: 'ISTP', en: 'The Virtuoso', fr: 'Le Virtuose', color: '#7dd3fc' },
]

export function ArchetypeMarquee() {
  const { i18n } = useTranslation()
  const isFr = i18n.language.startsWith('fr')
  const sectionRef = useRef<HTMLElement>(null)
  const row1Ref = useRef<HTMLDivElement>(null)
  const row2Ref = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const section = sectionRef.current
    const row1 = row1Ref.current
    const row2 = row2Ref.current
    if (!section || !row1 || !row2) return

    const ctx = gsap.context(() => {
      const tween1 = gsap.to(row1, {
        xPercent: -50,
        duration: 28,
        ease: 'none',
        repeat: -1,
      })

      const tween2 = gsap.fromTo(
        row2,
        { xPercent: -50 },
        {
          xPercent: 0,
          duration: 34,
          ease: 'none',
          repeat: -1,
        },
      )

      let velocityTimeout: ReturnType<typeof setTimeout> | null = null

      ScrollTrigger.create({
        trigger: document.documentElement,
        start: 'top top',
        end: 'bottom bottom',
        onUpdate: (self) => {
          const velocity = self.getVelocity()
          const boost = gsap.utils.clamp(-5, 5, velocity / 450)
          const dir = self.direction === 1 ? 1 : -1
          const speed = dir * (1 + Math.abs(boost))

          gsap.to([tween1, tween2], {
            timeScale: speed,
            duration: 0.25,
            overwrite: true,
          })

          if (velocityTimeout) clearTimeout(velocityTimeout)
          velocityTimeout = setTimeout(() => {
            gsap.to([tween1, tween2], {
              timeScale: dir,
              duration: 0.8,
              ease: 'power2.out',
              overwrite: true,
            })
          }, 140)
        },
      })
    }, section)

    return () => ctx.revert()
  }, [])

  return (
    <section
      ref={sectionRef}
      className="relative z-10 my-8 w-screen overflow-hidden py-8 select-none [mask-image:linear-gradient(to_right,transparent,black_10%,black_90%,transparent)]"
    >
      <div className="mb-5 flex w-max will-change-transform" ref={row1Ref}>
        {[0, 1].map((dup) => (
          <div key={dup} className="flex shrink-0 items-center gap-10 pr-10">
            {ARCHETYPES_ROW_1.map((code, idx) => (
              <div key={`${dup}-${code}-${idx}`} className="flex items-center gap-10">
                <span className="font-serif text-5xl tracking-tight text-transparent [-webkit-text-stroke:1px_rgba(233,195,73,0.32)] transition-colors duration-300 hover:text-[#e9c349]/20 sm:text-7xl">
                  {code}
                </span>
                <span className="text-lg text-[#e9c349]/40">✦</span>
              </div>
            ))}
          </div>
        ))}
      </div>

      <div className="flex w-max will-change-transform" ref={row2Ref}>
        {[0, 1].map((dup) => (
          <div key={dup} className="flex shrink-0 items-center gap-4 pr-4">
            {ARCHETYPES_ROW_2.map((item) => (
              <Link
                key={`${dup}-${item.code}`}
                to="/discover"
                className="group flex items-center gap-3 rounded-full border border-white/10 bg-white/[0.03] px-5 py-2.5 backdrop-blur-md transition-all duration-300 hover:border-[#e9c349]/45 hover:bg-[#e9c349]/10"
              >
                <span
                  style={{ backgroundColor: item.color }}
                  className="h-2 w-2 rounded-full shadow-[0_0_10px_currentColor]"
                />
                <span className="font-mono text-xs font-bold tracking-widest text-[#e9c349]">
                  {item.code}
                </span>
                <span className="text-xs text-[#c9ebd0]/80 group-hover:text-white">
                  {isFr ? item.fr : item.en}
                </span>
              </Link>
            ))}
          </div>
        ))}
      </div>
    </section>
  )
}
