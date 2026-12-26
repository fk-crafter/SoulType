import { useEffect, useRef } from 'react'
import { useNavigate } from '@tanstack/react-router'
import { useTranslation } from 'react-i18next'
import gsap from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import { detectBrowserLanguage } from '@/i18n'
import { HeroSection } from '@/components/home/HeroSection'
import { ArchetypeMarquee } from '@/components/home/ArchetypeMarquee'
import { Navbar } from '@/components/home/Navbar'
import { ValueProposition } from '@/components/home/ValueProposition'
import { FeaturesBento } from '@/components/home/FeaturesBento'
import { HowItWorks } from '@/components/home/HowItWorks'
import { FoundersNote } from '@/components/home/FoundersNote'
import { Pricing } from '#/components/home/Pricing'
import { FAQ } from '#/components/home/FAQ'
import { CTA } from '#/components/home/CTA'
import { Footer } from '#/components/home/Footer'

gsap.registerPlugin(ScrollTrigger)

export function HomeContent({
  usersHelped = 1205,
}: { usersHelped?: number } = {}) {
  const navigate = useNavigate()
  const { i18n } = useTranslation()
  const wrapperRef = useRef<HTMLDivElement>(null)
  const progressRef = useRef<HTMLDivElement>(null)
  const orb1Ref = useRef<HTMLDivElement>(null)
  const orb2Ref = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (typeof window !== 'undefined' && window.location.pathname === '/') {
      const detected = detectBrowserLanguage()
      if (detected === 'fr') {
        void i18n.changeLanguage('fr')
        navigate({ to: '/fr', replace: true })
      } else {
        if (i18n.language !== 'en') {
          void i18n.changeLanguage('en')
        }
      }
    }
  }, [i18n, navigate])

  useEffect(() => {
    const wrapper = wrapperRef.current
    if (!wrapper) return

    const ctx = gsap.context(() => {
      if (progressRef.current) {
        gsap.to(progressRef.current, {
          scaleX: 1,
          ease: 'none',
          scrollTrigger: {
            trigger: wrapper,
            start: 'top top',
            end: 'bottom bottom',
            scrub: 0.2,
          },
        })
      }

      if (orb1Ref.current) {
        gsap.to(orb1Ref.current, {
          y: 260,
          x: 120,
          ease: 'none',
          scrollTrigger: {
            trigger: wrapper,
            start: 'top top',
            end: 'bottom bottom',
            scrub: 1.5,
          },
        })
      }

      if (orb2Ref.current) {
        gsap.to(orb2Ref.current, {
          y: -220,
          x: -100,
          ease: 'none',
          scrollTrigger: {
            trigger: wrapper,
            start: 'top top',
            end: 'bottom bottom',
            scrub: 1.5,
          },
        })
      }
    }, wrapper)

    return () => ctx.revert()
  }, [])

  return (
    <div
      ref={wrapperRef}
      className="relative flex min-h-screen flex-col overflow-x-clip bg-[#001809] font-sans text-[#c9ebd0]"
    >
      <div
        ref={progressRef}
        style={{ transform: 'scaleX(0)', transformOrigin: 'left' }}
        className="pointer-events-none fixed left-0 right-0 top-0 z-50 h-[2px] bg-linear-to-r from-[#e9c349] via-[#f9e18b] to-[#c5c0fe] shadow-[0_0_12px_rgba(233,195,73,0.85)]"
      />

      <div
        ref={orb1Ref}
        className="pointer-events-none absolute -left-40 -top-40 z-0 h-150 w-150 rounded-full bg-[radial-gradient(circle,rgba(233,195,73,0.12)_0%,transparent_70%)] will-change-transform"
      />
      <div
        ref={orb2Ref}
        className="pointer-events-none absolute -right-40 top-1/3 z-0 h-150 w-150 rounded-full bg-[radial-gradient(circle,rgba(197,192,254,0.12)_0%,transparent_70%)] will-change-transform"
      />

      <Navbar />

      <main className="relative z-10 flex flex-1 flex-col items-center px-6 pb-32 pt-32 md:px-12">
        <HeroSection usersHelped={usersHelped} />
        <ArchetypeMarquee />
        <ValueProposition />
        <FeaturesBento />
        <HowItWorks />
        <FoundersNote />
        <Pricing />
        <FAQ />
        <CTA />
        <Footer />
      </main>
    </div>
  )
}
