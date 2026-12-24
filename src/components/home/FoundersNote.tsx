import { useEffect, useRef } from 'react'
import gsap from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import { Quote, Sparkles } from 'lucide-react'
import { useTranslation } from 'react-i18next'

gsap.registerPlugin(ScrollTrigger)

export function FoundersNote() {
  const { t } = useTranslation()
  const sectionRef = useRef<HTMLElement>(null)
  const cardRef = useRef<HTMLDivElement>(null)
  const glowRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const section = sectionRef.current
    if (!section) return

    const ctx = gsap.context(() => {
      const tl = gsap.timeline({
        scrollTrigger: {
          trigger: section,
          start: 'top 78%',
          once: true,
        },
        defaults: { ease: 'power3.out' },
      })

      tl.from(cardRef.current, {
        y: 36,
        scale: 0.96,
        opacity: 0,
        duration: 0.8,
      }).from(
        '.founder-reveal',
        {
          y: 22,
          opacity: 0,
          duration: 0.7,
          stagger: 0.12,
        },
        '-=0.45',
      )

      if (glowRef.current) {
        gsap.fromTo(
          glowRef.current,
          { scale: 0.75, opacity: 0.06 },
          {
            scale: 1.25,
            opacity: 0.22,
            ease: 'none',
            scrollTrigger: {
              trigger: section,
              start: 'top bottom',
              end: 'bottom top',
              scrub: 1.2,
            },
          },
        )
      }
    }, section)

    return () => ctx.revert()
  }, [])

  return (
    <section
      ref={sectionRef}
      className="relative z-10 mt-28 flex w-full max-w-4xl flex-col items-center px-4 sm:mt-36 sm:px-6"
    >
      <div
        ref={cardRef}
        className="relative w-full overflow-hidden rounded-[2rem] border border-[#e9c349]/20 bg-[rgba(197,192,254,0.015)] p-6 shadow-[0_0_50px_rgba(233,195,73,0.05)] backdrop-blur-xl will-change-transform sm:rounded-3xl sm:p-12"
      >
        <div
          ref={glowRef}
          className="pointer-events-none absolute -right-20 -top-20 h-64 w-64 rounded-full bg-[#e9c349] opacity-10 blur-[80px] will-change-transform"
        />
        <div className="pointer-events-none absolute -bottom-20 -left-20 h-64 w-64 rounded-full bg-[#c5c0fe] opacity-5 blur-[80px]" />

        <div className="relative z-10 flex flex-col items-start gap-4 sm:gap-6">
          <div className="founder-reveal flex items-center gap-2.5 sm:gap-3">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#e9c349]/15 text-[#e9c349] sm:h-10 sm:w-10 sm:rounded-xl">
              <Quote className="h-4 w-4 sm:h-5 sm:w-5" />
            </div>
            <span className="text-[11px] font-bold uppercase tracking-widest text-[#e9c349] sm:text-xs">
              {t('founder.badge')}
            </span>
          </div>

          <h3 className="founder-reveal font-serif text-[22px] font-normal leading-snug text-[#c9ebd0] sm:text-3xl">
            {t('founder.title')}
          </h3>

          <div className="space-y-3 text-[13px] leading-relaxed text-[#c8c5d0]/80 sm:space-y-4 sm:text-base sm:leading-relaxed">
            <p className="founder-reveal">{t('founder.p1')}</p>
            <p className="founder-reveal">{t('founder.p2')}</p>
          </div>

          <div className="founder-reveal mt-1 flex w-full items-center gap-3 border-t border-white/5 pt-4">
            <div className="flex h-8 w-8 items-center justify-center rounded-full bg-linear-to-tr from-[#e9c349] to-[#c5c0fe] text-[10px] font-bold text-[#001809] shadow-md sm:h-9 sm:w-9 sm:text-xs">
              <Sparkles className="h-3.5 w-3.5 fill-current sm:h-4 sm:w-4" />
            </div>
            <div>
              <p className="text-[11px] font-bold text-[#c9ebd0] sm:text-xs">
                {t('founder.author')}
              </p>
              <p className="text-[10px] text-[#c8c5d0]/50 sm:text-[11px]">
                {t('founder.role')}
              </p>
            </div>
          </div>
        </div>
      </div>
    </section>
  )
}
