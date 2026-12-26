import { useEffect, useRef } from 'react'
import { Link } from '@tanstack/react-router'
import gsap from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import { Button } from '@/components/ui/button'
import { ArrowRight } from 'lucide-react'
import { BorderBeam } from '@/components/ui/border-beam'
import { useTranslation } from 'react-i18next'

gsap.registerPlugin(ScrollTrigger)

export function CTA() {
  const { t } = useTranslation()
  const sectionRef = useRef<HTMLElement>(null)
  const cardRef = useRef<HTMLDivElement>(null)
  const glowRef = useRef<HTMLDivElement>(null)
  const btnWrapRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const section = sectionRef.current
    if (!section) return

    const ctx = gsap.context(() => {
      if (cardRef.current) {
        gsap.fromTo(
          cardRef.current,
          { scale: 0.88, y: 40, opacity: 0.4 },
          {
            scale: 1,
            y: 0,
            opacity: 1,
            ease: 'none',
            scrollTrigger: {
              trigger: section,
              start: 'top 90%',
              end: 'top 42%',
              scrub: 0.8,
            },
          },
        )
      }

      if (glowRef.current) {
        gsap.fromTo(
          glowRef.current,
          { scale: 0.55, opacity: 0.1 },
          {
            scale: 1.5,
            opacity: 0.35,
            ease: 'none',
            scrollTrigger: {
              trigger: section,
              start: 'top 90%',
              end: 'bottom 70%',
              scrub: 1,
            },
          },
        )
      }
    }, section)

    const btnWrap = btnWrapRef.current
    const handleMove = (e: MouseEvent) => {
      if (!btnWrap) return
      const rect = btnWrap.getBoundingClientRect()
      const dx = (e.clientX - (rect.left + rect.width / 2)) * 0.22
      const dy = (e.clientY - (rect.top + rect.height / 2)) * 0.28
      gsap.to(btnWrap, { x: dx, y: dy, duration: 0.35, ease: 'power2.out' })
    }
    const handleLeave = () => {
      if (!btnWrap) return
      gsap.to(btnWrap, {
        x: 0,
        y: 0,
        duration: 0.7,
        ease: 'elastic.out(1, 0.35)',
      })
    }

    btnWrap?.addEventListener('mousemove', handleMove)
    btnWrap?.addEventListener('mouseleave', handleLeave)

    return () => {
      btnWrap?.removeEventListener('mousemove', handleMove)
      btnWrap?.removeEventListener('mouseleave', handleLeave)
      ctx.revert()
    }
  }, [])

  return (
    <section
      ref={sectionRef}
      className="relative z-10 mb-10 mt-24 flex w-full max-w-4xl flex-col items-center px-4 text-center sm:mt-32 sm:px-6"
    >
      <div
        ref={cardRef}
        className="relative flex w-full flex-col items-center overflow-hidden rounded-2xl border border-[#e9c349]/25 bg-[rgba(233,195,73,0.025)] px-4 py-5 backdrop-blur-xl will-change-transform sm:rounded-3xl sm:px-12 sm:py-16 md:p-20"
      >
        <div className="absolute inset-0 z-0 bg-linear-to-b from-[#e9c349]/8 to-transparent" />
        <div
          ref={glowRef}
          className="pointer-events-none absolute -top-40 left-1/2 z-0 h-96 w-96 -translate-x-1/2 rounded-full bg-[#e9c349] opacity-20 blur-[110px] will-change-transform"
        />
        <BorderBeam duration={10} colorFrom="#e9c349" colorTo="#c5c0fe" />

        <h2 className="relative z-10 font-serif text-2xl font-normal leading-tight text-[#c9ebd0] sm:text-4xl md:text-6xl">
          {t('cta.titlePart1')}{' '}
          <span className="text-[#e9c349]">{t('cta.titleHighlight')}</span>
          {t('cta.titlePart2')}
        </h2>
        <p className="relative z-10 mx-auto mt-2 max-w-xl text-[13px] leading-snug text-[#c8c5d0] sm:mt-6 sm:text-lg sm:leading-relaxed">
          {t('cta.subtitle')}
        </p>
        <div
          ref={btnWrapRef}
          className="relative z-10 mt-4 will-change-transform sm:mt-10"
        >
          <Button
            asChild
            className="h-10 rounded-full bg-[#e9c349] px-5 text-sm font-bold text-[#001809] shadow-[0_0_30px_rgba(233,195,73,0.3)] transition-transform hover:scale-105 hover:bg-[#e9c349]/90 active:scale-95 sm:h-14 sm:px-10 sm:text-lg"
          >
            <Link to="/test">
              {t('cta.button')}{' '}
              <ArrowRight className="ml-2 h-4 w-4 sm:h-5 sm:w-5" />
            </Link>
          </Button>
        </div>
      </div>
    </section>
  )
}
