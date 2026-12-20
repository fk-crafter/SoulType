import { useEffect, useRef } from 'react'
import { Link } from '@tanstack/react-router'
import gsap from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import { Fingerprint, ArrowRight } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { Button } from '@/components/ui/button'
import { AnimatedShinyText } from '@/components/ui/animated-shiny-text'
import { Particles } from '@/components/ui/particles'

gsap.registerPlugin(ScrollTrigger)

const FLOATING_AVATARS = [
  {
    src: '/analyste.png',
    alt: 'Avatar Analyste',
    className:
      'top-2 xl:top-6 -left-2 xl:left-4 w-20 lg:w-24 xl:w-32 opacity-75',
    rotate: -8,
    floatY: -14,
    floatDuration: 4.8,
    depth: 22,
    scrollY: -70,
  },
  {
    src: '/sentinelle.png',
    alt: 'Avatar Sentinelle',
    className:
      'bottom-6 xl:bottom-8 -left-1 xl:left-6 w-18 lg:w-22 xl:w-28 opacity-70',
    rotate: 7,
    floatY: 14,
    floatDuration: 5.6,
    depth: -18,
    scrollY: -40,
  },
  {
    src: '/diplomate.png',
    alt: 'Avatar Diplomate',
    className:
      'top-2 xl:top-6 -right-2 xl:right-4 w-22 lg:w-26 xl:w-32 opacity-75',
    rotate: 8,
    floatY: 16,
    floatDuration: 5.2,
    depth: -24,
    scrollY: -85,
  },
  {
    src: '/explorateur.png',
    alt: 'Avatar Explorateur',
    className:
      'bottom-6 xl:bottom-8 -right-1 xl:right-6 w-18 lg:w-22 xl:w-28 opacity-70',
    rotate: -7,
    floatY: -16,
    floatDuration: 6.1,
    depth: 16,
    scrollY: -50,
  },
]

export function HeroSection({
  usersHelped: _usersHelped,
}: { usersHelped?: number } = {}) {
  const { t } = useTranslation()
  const sectionRef = useRef<HTMLElement>(null)
  const contentRef = useRef<HTMLDivElement>(null)
  const auraRef = useRef<HTMLDivElement>(null)
  const ctaWrapRef = useRef<HTMLDivElement>(null)
  const avatarRefs = useRef<Array<HTMLImageElement | null>>([])

  useEffect(() => {
    const section = sectionRef.current
    if (!section) return

    const ctx = gsap.context(() => {
      const tl = gsap.timeline({ defaults: { ease: 'power4.out' } })

      tl.from('.hero-badge', {
        y: 24,
        opacity: 0,
        scale: 0.92,
        duration: 0.75,
      })
        .from(
          '.hero-line-inner',
          {
            yPercent: 115,
            rotateZ: 1.8,
            opacity: 0,
            duration: 1.05,
            stagger: 0.11,
          },
          '-=0.45',
        )
        .from(
          '.hero-desc',
          {
            y: 26,
            opacity: 0,
            duration: 0.85,
          },
          '-=0.65',
        )
        .from(
          '.hero-cta',
          {
            y: 22,
            opacity: 0,
            scale: 0.94,
            duration: 0.75,
          },
          '-=0.55',
        )
        .from(
          '.hero-guarantee',
          {
            y: 14,
            opacity: 0,
            duration: 0.6,
            stagger: 0.08,
          },
          '-=0.45',
        )

      avatarRefs.current.forEach((img, index) => {
        if (!img) return
        const cfg = FLOATING_AVATARS[index]

        gsap.fromTo(
          img,
          {
            opacity: 0,
            scale: 0.75,
            y: 36,
            rotate: cfg.rotate * 1.4,
          },
          {
            opacity: 0.75,
            scale: 1,
            y: 0,
            rotate: cfg.rotate,
            duration: 1.15,
            delay: 0.25 + index * 0.1,
            ease: 'power3.out',
            onComplete: () => {
              gsap.to(img, {
                y: cfg.floatY,
                rotate: cfg.rotate * 0.55,
                duration: cfg.floatDuration,
                repeat: -1,
                yoyo: true,
                ease: 'sine.inOut',
              })
            },
          },
        )

        gsap.to(img, {
          yPercent: cfg.scrollY,
          ease: 'none',
          scrollTrigger: {
            trigger: section,
            start: 'top top',
            end: 'bottom top',
            scrub: 1.2,
          },
        })
      })

      if (contentRef.current) {
        gsap.to(contentRef.current, {
          y: -48,
          opacity: 0.25,
          scale: 0.97,
          ease: 'none',
          scrollTrigger: {
            trigger: section,
            start: 'top top',
            end: 'bottom top',
            scrub: 1,
          },
        })
      }
    }, section)

    const aura = auraRef.current
    const moveAuraX = aura
      ? gsap.quickTo(aura, 'x', { duration: 0.9, ease: 'power3.out' })
      : null
    const moveAuraY = aura
      ? gsap.quickTo(aura, 'y', { duration: 0.9, ease: 'power3.out' })
      : null

    const avatarParallax = avatarRefs.current.map((img) =>
      img
        ? {
            x: gsap.quickTo(img, 'x', { duration: 0.85, ease: 'power3.out' }),
          }
        : null,
    )

    const handleMouseMove = (e: MouseEvent) => {
      const rect = section.getBoundingClientRect()
      const relX = e.clientX - rect.left
      const relY = e.clientY - rect.top
      const normX = (relX / rect.width - 0.5) * 2

      if (moveAuraX && moveAuraY) {
        moveAuraX(relX - 240)
        moveAuraY(relY - 240)
      }

      avatarParallax.forEach((ctrl, idx) => {
        if (!ctrl) return
        ctrl.x(normX * FLOATING_AVATARS[idx].depth)
      })
    }

    const ctaWrap = ctaWrapRef.current
    const handleCtaMove = (e: MouseEvent) => {
      if (!ctaWrap) return
      const rect = ctaWrap.getBoundingClientRect()
      const dx = (e.clientX - (rect.left + rect.width / 2)) * 0.22
      const dy = (e.clientY - (rect.top + rect.height / 2)) * 0.28
      gsap.to(ctaWrap, {
        x: dx,
        y: dy,
        duration: 0.35,
        ease: 'power2.out',
      })
    }

    const handleCtaLeave = () => {
      if (!ctaWrap) return
      gsap.to(ctaWrap, {
        x: 0,
        y: 0,
        duration: 0.7,
        ease: 'elastic.out(1, 0.35)',
      })
    }

    section.addEventListener('mousemove', handleMouseMove)
    ctaWrap?.addEventListener('mousemove', handleCtaMove)
    ctaWrap?.addEventListener('mouseleave', handleCtaLeave)

    return () => {
      section.removeEventListener('mousemove', handleMouseMove)
      ctaWrap?.removeEventListener('mousemove', handleCtaMove)
      ctaWrap?.removeEventListener('mouseleave', handleCtaLeave)
      ctx.revert()
    }
  }, [])

  return (
    <section
      ref={sectionRef}
      className="relative z-10 flex w-full max-w-6xl flex-col items-center pt-4 pb-16 text-center sm:pb-24"
    >
      <div
        ref={auraRef}
        className="pointer-events-none absolute top-0 left-0 -z-10 hidden h-[480px] w-[480px] rounded-full bg-[radial-gradient(circle,rgba(233,195,73,0.16)_0%,rgba(197,192,254,0.06)_45%,transparent_72%)] blur-2xl lg:block"
      />

      <div className="pointer-events-none absolute inset-0 -z-20 h-full w-full">
        <Particles
          className="absolute inset-0 z-0 h-full w-full"
          quantity={120}
          ease={80}
          color="#c5c0fe"
          staticity={40}
        />
      </div>

      <div className="pointer-events-none absolute inset-0 -z-10 mx-auto hidden w-full lg:block">
        {FLOATING_AVATARS.map((avatar, index) => (
          <img
            key={avatar.src}
            ref={(el) => {
              avatarRefs.current[index] = el
            }}
            src={avatar.src}
            alt={avatar.alt}
            className={`absolute drop-shadow-[0_14px_32px_rgba(0,0,0,0.55)] will-change-transform ${avatar.className}`}
          />
        ))}
      </div>

      <div
        ref={contentRef}
        className="relative z-10 flex w-full flex-col items-center gap-8 sm:gap-7 lg:gap-8 will-change-transform"
      >
        <div className="hero-badge relative z-10 flex items-center justify-center">
          <div className="group inline-flex items-center gap-2 rounded-full border border-[#e9c349]/30 bg-[#e9c349]/10 px-4 py-1.5 font-sans text-xs font-medium backdrop-blur-md transition-all duration-300 hover:border-[#e9c349]/60 hover:bg-[#e9c349]/20 hover:shadow-[0_0_20px_rgba(233,195,73,0.2)] sm:text-sm">
            <AnimatedShinyText className="inline-flex items-center justify-center gap-2 text-[#e9c349]">
              <Fingerprint className="h-4 w-4 transition-transform duration-300 group-hover:scale-110" />
              <span>{t('hero.badge')}</span>
            </AnimatedShinyText>
          </div>
        </div>

        <h1 className="max-w-3xl font-serif text-3xl font-normal leading-[1.15] tracking-tight text-[#c9ebd0] sm:text-4xl md:text-[46px] lg:text-[54px]">
          <span className="block overflow-hidden py-0.5">
            <span className="hero-line-inner block will-change-transform">
              {t('hero.titlePart1')}
            </span>
          </span>
          <span className="block overflow-hidden py-0.5">
            <span className="hero-line-inner block will-change-transform">
              {t('hero.titlePart2')}
            </span>
          </span>
          <span className="block overflow-hidden py-0.5">
            <span className="hero-line-inner block bg-linear-to-r from-[#e9c349] via-[#f9e18b] to-[#e9c349] bg-clip-text text-transparent will-change-transform">
              {t('hero.titleSoulCoach')}
            </span>
          </span>
        </h1>

        <p className="hero-desc mx-auto max-w-2xl px-4 font-sans text-base leading-relaxed text-[#c8c5d0] sm:px-0 sm:text-base md:text-lg">
          {t('hero.description')}
        </p>

        <div
          ref={ctaWrapRef}
          className="hero-cta flex flex-col items-center gap-6 will-change-transform sm:flex-row"
        >
          <Button
            asChild
            className="group relative h-13 overflow-hidden rounded-full bg-[#e9c349] px-9 font-sans text-sm font-semibold text-[#001809] shadow-[0_0_25px_rgba(233,195,73,0.25)] transition-all duration-500 hover:bg-[#f6d773] hover:shadow-[0_0_45px_rgba(233,195,73,0.65)] active:scale-[0.98] sm:text-base"
          >
            <Link to="/test">
              <span className="relative z-10 flex items-center">
                {t('hero.cta')}
                <ArrowRight className="ml-2 h-4 w-4 transition-transform duration-300 group-hover:translate-x-1" />
              </span>
              <div className="absolute inset-0 -z-10 flex h-full w-full items-center justify-center">
                <div className="h-full w-[200%] translate-x-[-150%] skew-x-[-15deg] bg-linear-to-r from-transparent via-white/55 to-transparent transition-transform duration-1000 ease-in-out group-hover:translate-x-[150%]" />
              </div>
            </Link>
          </Button>
        </div>

        <div className="flex flex-wrap items-center justify-center gap-x-6 gap-y-2 pt-4 sm:pt-1 font-sans text-xs text-[#c8c5d0]/75">
          <div className="hero-guarantee flex items-center gap-1.5">
            <span className="text-[#e9c349]">✓</span>
            <span>{t('hero.guarantee1')}</span>
          </div>
          <div className="hero-guarantee hidden h-3 w-px bg-white/10 sm:block" />
          <div className="hero-guarantee flex items-center gap-1.5">
            <span className="text-[#e9c349]">✓</span>
            <span>{t('hero.guarantee2')}</span>
          </div>
          <div className="hero-guarantee hidden h-3 w-px bg-white/10 sm:block" />
          <div className="hero-guarantee flex items-center gap-1.5">
            <span className="text-[#e9c349]">✓</span>
            <span>{t('hero.guarantee3')}</span>
          </div>
        </div>
      </div>
    </section>
  )
}
