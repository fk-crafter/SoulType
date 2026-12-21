import { useEffect, useRef, useState } from 'react'
import { motion, useScroll, useTransform } from 'motion/react'
import gsap from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import {
  ClipboardList,
  MessageSquare,
  TrendingUp,
  Sparkles,
  Check,
} from 'lucide-react'
import { Card } from '@/components/ui/card'
import { FlickeringGrid } from '@/components/ui/flickering-grid'
import { useTranslation } from 'react-i18next'

gsap.registerPlugin(ScrollTrigger)

export function HowItWorks() {
  const { t, i18n } = useTranslation()
  const isFr = i18n.language.startsWith('fr')
  const sectionRef = useRef<HTMLElement>(null)
  const pinWrapRef = useRef<HTMLDivElement>(null)
  const mobileContainerRef = useRef<HTMLDivElement>(null)
  const progressBarRef = useRef<HTMLDivElement>(null)
  const [activeStep, setActiveStep] = useState(0)

  const { scrollYProgress } = useScroll({
    target: mobileContainerRef,
    offset: ['start center', 'end center'],
  })

  const mobileLineHeight = useTransform(scrollYProgress, [0, 1], ['0%', '100%'])

  const steps = [
    {
      num: '01',
      icon: ClipboardList,
      title: t('howItWorks.step1Title'),
      description: t('howItWorks.step1Desc'),
    },
    {
      num: '02',
      icon: MessageSquare,
      title: t('howItWorks.step2Title'),
      description: t('howItWorks.step2Desc'),
    },
    {
      num: '03',
      icon: TrendingUp,
      title: t('howItWorks.step3Title'),
      description: t('howItWorks.step3Desc'),
    },
  ]

  useEffect(() => {
    const section = sectionRef.current
    const pinWrap = pinWrapRef.current
    if (!section || !pinWrap) return

    const mm = gsap.matchMedia()

    mm.add('(min-width: 1024px)', () => {
      const ctx = gsap.context(() => {
        gsap.from('.hiw-heading', {
          y: 36,
          opacity: 0,
          duration: 0.9,
          ease: 'power3.out',
          scrollTrigger: {
            trigger: section,
            start: 'top 80%',
            once: true,
          },
        })

        ScrollTrigger.create({
          trigger: pinWrap,
          start: 'top 20%',
          end: 'bottom bottom',
          scrub: 0.5,
          onUpdate: (self) => {
            if (progressBarRef.current) {
              gsap.set(progressBarRef.current, {
                scaleY: self.progress,
              })
            }
            const nextStep = Math.min(2, Math.floor(self.progress * 3))
            setActiveStep((prev) => (prev === nextStep ? prev : nextStep))
          },
        })
      }, section)

      return () => ctx.revert()
    })

    return () => mm.revert()
  }, [])

  return (
    <section
      ref={sectionRef}
      className="relative z-10 mt-32 flex w-full max-w-6xl flex-col items-center px-4 sm:px-6"
    >
      <div className="pointer-events-none absolute inset-0 z-0 h-full w-full opacity-25 mask-[radial-gradient(ellipse_at_center,black,transparent_80%)]">
        <FlickeringGrid
          className="absolute inset-0 z-0 size-full"
          squareSize={4}
          gridGap={6}
          color="#e9c349"
          maxOpacity={0.45}
          flickerChance={0.08}
        />
      </div>

      <div className="hiw-heading relative z-10 mb-14 px-2 text-center lg:mb-16">
        <h2 className="font-serif text-3xl font-normal text-[#c9ebd0] sm:text-5xl md:text-6xl">
          {t('howItWorks.heading')}
        </h2>
        <p className="mx-auto mt-5 max-w-2xl text-base text-[#c8c5d0] sm:text-xl">
          {t('howItWorks.subheading')}
        </p>
      </div>

      <div
        ref={pinWrapRef}
        className="relative z-10 hidden w-full lg:block lg:h-[240vh]"
      >
        <div className="sticky top-36 grid w-full grid-cols-12 items-center gap-12 py-6">
        <div className="relative col-span-6 flex flex-col gap-6 pl-8">
          <div className="absolute bottom-6 left-2 top-6 w-px bg-[#e9c349]/15" />
          <div
            ref={progressBarRef}
            style={{ transform: 'scaleY(0)', transformOrigin: 'top' }}
            className="absolute bottom-6 left-2 top-6 w-px bg-linear-to-b from-[#e9c349] via-[#f6d773] to-[#c5c0fe] shadow-[0_0_14px_rgba(233,195,73,0.75)]"
          />

          {steps.map((step, index) => {
            const isActive = activeStep === index
            const isDone = activeStep > index
            const Icon = step.icon

            return (
              <div
                key={step.num}
                className={`relative rounded-3xl border p-6 transition-all duration-500 ${
                  isActive
                    ? 'border-[#e9c349]/45 bg-[#021f0f]/95 shadow-[0_0_35px_rgba(233,195,73,0.12)]'
                    : 'border-white/5 bg-[#001809]/60 opacity-45'
                }`}
              >
                <div
                  className={`absolute -left-[33px] top-1/2 flex h-4 w-4 -translate-y-1/2 items-center justify-center rounded-full border transition-all duration-500 ${
                    isActive
                      ? 'scale-125 border-[#e9c349] bg-[#e9c349] shadow-[0_0_14px_#e9c349]'
                      : isDone
                        ? 'border-[#e9c349]/80 bg-[#001809]'
                        : 'border-white/20 bg-[#001809]'
                  }`}
                >
                  {isDone && <Check className="h-2.5 w-2.5 text-[#e9c349]" />}
                </div>

                <div className="flex items-start gap-4">
                  <div
                    className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl border transition-all duration-500 ${
                      isActive
                        ? 'border-[#e9c349]/50 bg-[#e9c349]/15 text-[#e9c349]'
                        : 'border-white/10 bg-white/5 text-[#c8c5d0]/60'
                    }`}
                  >
                    <Icon className="h-5 w-5" />
                  </div>
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <span className="font-mono text-xs font-bold tracking-widest text-[#e9c349]">
                        {step.num}
                      </span>
                      <h3
                        className={`font-serif text-xl transition-colors duration-300 ${
                          isActive ? 'text-[#e9c349]' : 'text-[#c9ebd0]'
                        }`}
                      >
                        {step.title}
                      </h3>
                    </div>
                    <p className="mt-2 text-sm leading-relaxed text-[#c8c5d0]/80">
                      {step.description}
                    </p>
                  </div>
                </div>
              </div>
            )
          })}
        </div>

        <div className="col-span-6">
          <div className="relative flex min-h-[440px] w-full flex-col justify-between overflow-hidden rounded-[2.25rem] border border-[#e9c349]/25 bg-linear-to-b from-[#032110]/95 to-[#001809] p-8 shadow-[0_25px_80px_rgba(0,0,0,0.65)] backdrop-blur-xl">
            <div className="pointer-events-none absolute -right-20 -top-20 h-64 w-64 rounded-full bg-[radial-gradient(circle,rgba(233,195,73,0.18)_0%,transparent_70%)]" />
            <div className="pointer-events-none absolute -bottom-12 right-6 select-none font-serif text-[160px] font-bold leading-none text-[#e9c349]/[0.06] transition-all duration-500">
              {steps[activeStep].num}
            </div>

            <div className="relative z-10 flex items-center justify-between">
              <span className="inline-flex items-center gap-2 rounded-full border border-[#e9c349]/30 bg-[#e9c349]/10 px-3.5 py-1 text-xs font-bold tracking-widest text-[#e9c349] uppercase">
                <Sparkles className="h-3.5 w-3.5" />
                {isFr ? `Étape ${activeStep + 1} / 3` : `Step ${activeStep + 1} / 3`}
              </span>
              <div className="flex gap-1.5">
                {steps.map((s, i) => (
                  <span
                    key={s.num}
                    className={`h-1.5 rounded-full transition-all duration-500 ${
                      activeStep === i
                        ? 'w-7 bg-[#e9c349]'
                        : 'w-2 bg-white/15'
                    }`}
                  />
                ))}
              </div>
            </div>

            <div className="relative z-10 my-8 flex flex-1 flex-col justify-center">
              {activeStep === 0 && (
                <div className="flex flex-col gap-5 animate-in fade-in slide-in-from-bottom-3 duration-500">
                  <div className="flex items-baseline justify-between">
                    <div>
                      <p className="text-xs font-semibold tracking-widest text-[#c8c5d0]/60 uppercase">
                        {isFr ? 'Archétype détecté' : 'Detected Archetype'}
                      </p>
                      <p className="mt-1 font-serif text-5xl text-[#e9c349]">
                        INTJ-A
                      </p>
                    </div>
                    <span className="rounded-full border border-white/10 bg-white/5 px-3.5 py-1 text-xs font-medium text-[#c9ebd0]">
                      {isFr ? "L'Architecte" : 'The Architect'}
                    </span>
                  </div>

                  <div className="space-y-3.5 pt-2">
                    {[
                      { label: 'Intuition (N)', pct: '84%', color: 'bg-[#c5c0fe]' },
                      { label: isFr ? 'Pensée (T)' : 'Thinking (T)', pct: '78%', color: 'bg-[#c9ebd0]' },
                      { label: isFr ? 'Jugement (J)' : 'Judging (J)', pct: '72%', color: 'bg-[#e9c349]' },
                    ].map((bar) => (
                      <div key={bar.label} className="space-y-1.5">
                        <div className="flex justify-between text-xs text-[#c8c5d0]/80">
                          <span>{bar.label}</span>
                          <span className="font-semibold text-white">{bar.pct}</span>
                        </div>
                        <div className="h-2 w-full overflow-hidden rounded-full bg-white/10">
                          <div
                            style={{ width: bar.pct }}
                            className={`h-full rounded-full ${bar.color}`}
                          />
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {activeStep === 1 && (
                <div className="flex flex-col gap-4 animate-in fade-in slide-in-from-bottom-3 duration-500">
                  <div className="ml-auto max-w-[85%] rounded-2xl rounded-br-sm border border-white/10 bg-white/[0.06] px-4 py-3 text-sm text-[#c9ebd0]">
                    {isFr
                      ? "J'ai l'impression de trop réfléchir avant de passer à l'action aujourd'hui."
                      : 'I feel like I am overthinking everything before taking action today.'}
                  </div>
                  <div className="mr-auto max-w-[90%] rounded-2xl rounded-bl-sm border border-[#e9c349]/30 bg-[#e9c349]/10 px-4 py-3.5 text-sm leading-relaxed text-[#c9ebd0]">
                    <span className="mb-1 block text-[10px] font-bold tracking-widest text-[#e9c349] uppercase">
                      Soul Coach • INTJ
                    </span>
                    {isFr
                      ? 'Ton esprit cherche la stratégie parfaite avant de bouger. Et si tu choisissais une seule micro-action imparfaite de 10 minutes maintenant ?'
                      : 'Your mind looks for the perfect strategy before moving. What if you picked one imperfect 10-minute action right now?'}
                  </div>
                </div>
              )}

              {activeStep === 2 && (
                <div className="flex flex-col gap-5 animate-in fade-in slide-in-from-bottom-3 duration-500">
                  <div className="rounded-2xl border border-[#e9c349]/25 bg-[#e9c349]/[0.07] p-5">
                    <p className="text-[11px] font-bold tracking-widest text-[#e9c349] uppercase">
                      {isFr ? 'Climat de la semaine' : 'Weekly Climate'}
                    </p>
                    <p className="mt-1.5 font-serif text-2xl text-[#c9ebd0]">
                      {isFr
                        ? 'Clarté intérieure & élan créatif'
                        : 'Inner Clarity & Creative Momentum'}
                    </p>
                  </div>
                  <div className="grid grid-cols-2 gap-3">
                    <div className="rounded-2xl border border-white/10 bg-white/[0.03] p-4">
                      <p className="text-[11px] text-[#c8c5d0]/60">
                        {isFr ? 'Calibration IA' : 'AI Calibration'}
                      </p>
                      <p className="mt-1 font-serif text-3xl text-[#e9c349]">
                        94%
                      </p>
                    </div>
                    <div className="rounded-2xl border border-white/10 bg-white/[0.03] p-4">
                      <p className="text-[11px] text-[#c8c5d0]/60">
                        {isFr ? 'Série Journal' : 'Journal Streak'}
                      </p>
                      <p className="mt-1 font-serif text-3xl text-[#c9ebd0]">
                        7 {isFr ? 'jours' : 'days'}
                      </p>
                    </div>
                  </div>
                </div>
              )}
            </div>

            <div className="relative z-10 border-t border-white/10 pt-4 text-xs text-[#c8c5d0]/60">
              {isFr
                ? 'Scrollez pour explorer chaque étape du sanctuaire'
                : 'Scroll to explore each step of your sanctuary'}
            </div>
          </div>
        </div>
        </div>
      </div>

      <div
        ref={mobileContainerRef}
        className="relative z-10 mx-auto flex w-full max-w-3xl flex-col items-center gap-16 py-10 lg:hidden"
      >
        <div className="absolute bottom-0 left-1/2 top-0 z-0 w-px -translate-x-1/2 bg-[#e9c349]/10" />

        <motion.div
          style={{ height: mobileLineHeight }}
          className="absolute left-1/2 top-0 z-0 w-px -translate-x-1/2 bg-linear-to-b from-[#e9c349] to-[#f6d773] shadow-[0_0_15px_rgba(233,195,73,0.6)]"
        />

        {steps.map((step, index) => (
          <div
            key={step.num}
            className="relative z-10 flex w-full flex-col items-center gap-8"
          >
            <motion.div
              initial={{ opacity: 0.2, filter: 'blur(10px)', scale: 0.8 }}
              whileInView={{ opacity: 1, filter: 'blur(0px)', scale: 1 }}
              viewport={{ once: true, margin: '0px 0px -45% 0px' }}
              transition={{ duration: 0.6, ease: 'easeOut' }}
              className="relative z-20 flex h-16 w-16 items-center justify-center rounded-2xl border border-[#e9c349]/30 bg-[#001809] text-[#e9c349] shadow-[0_0_30px_rgba(233,195,73,0.15)]"
            >
              <step.icon className="h-7 w-7" />
            </motion.div>

            <motion.div
              initial={{ opacity: 0.2, filter: 'blur(15px)', y: 40 }}
              whileInView={{ opacity: 1, filter: 'blur(0px)', y: 0 }}
              viewport={{ once: true, margin: '0px 0px -45% 0px' }}
              transition={{ duration: 0.7, delay: 0.1, ease: 'easeOut' }}
              className="w-full px-2 sm:px-0"
            >
              <Card className="group relative mx-auto flex w-full max-w-xl flex-col overflow-hidden border border-[#e9c349]/20 bg-[#001809] px-6 py-10 text-center transition-all duration-500 hover:border-[#e9c349]/50 hover:bg-[#021f0f] hover:shadow-[0_0_30px_rgba(233,195,73,0.1)] sm:px-10">
                <div className="pointer-events-none absolute -bottom-8 -right-4 select-none font-serif text-[150px] font-bold leading-none text-[#e9c349]/2 transition-colors duration-500 group-hover:text-[#e9c349]/10">
                  {index + 1}
                </div>

                <div className="relative z-10 flex flex-col items-center">
                  <h3 className="mb-4 font-serif text-xl sm:text-2xl text-[#c9ebd0] transition-colors duration-300 group-hover:text-[#e9c349]">
                    {step.title}
                  </h3>
                  <p className="text-sm sm:text-base leading-relaxed text-[#c8c5d0]/70">
                    {step.description}
                  </p>
                </div>
              </Card>
            </motion.div>
          </div>
        ))}
      </div>
    </section>
  )
}
