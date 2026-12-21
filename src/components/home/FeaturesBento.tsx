import { useEffect, useRef, useState } from 'react'
import {
  motion,
  useScroll,
  useMotionValueEvent,
  useInView,
  useMotionValue,
  useTransform,
  animate,
} from 'motion/react'
import {
  MessageSquare,
  Target,
  BookOpen,
  UserCircle,
  Feather,
} from 'lucide-react'
import { Card } from '@/components/ui/card'
import { useTranslation } from 'react-i18next'

export function FeaturesBento() {
  const { t } = useTranslation()
  const journalRef = useRef<HTMLDivElement>(null)
  const scoreRef = useRef<HTMLDivElement>(null)
  const chatCardRef = useRef<HTMLDivElement>(null)
  const [isJournalOpen, setIsJournalOpen] = useState(false)
  const [isAiTyping, setIsAiTyping] = useState(true)

  const isChatInView = useInView(chatCardRef, { amount: 0.75 })

  useEffect(() => {
    if (!isChatInView) {
      setIsAiTyping(true)
      return
    }
    let timeoutId: ReturnType<typeof setTimeout>
    const cycle = (typing: boolean) => {
      setIsAiTyping(typing)
      timeoutId = setTimeout(() => cycle(!typing), typing ? 1600 : 3800)
    }
    setIsAiTyping(true)
    timeoutId = setTimeout(() => cycle(false), 1600)
    return () => clearTimeout(timeoutId)
  }, [isChatInView])

  const isScoreInView = useInView(scoreRef, { once: true })
  const scoreCount = useMotionValue(0)
  const roundedScore = useTransform(scoreCount, (latest) => Math.round(latest))

  useEffect(() => {
    if (isScoreInView) {
      const controls = animate(scoreCount, 87, {
        duration: 1.5,
        delay: 0.5,
        ease: 'easeOut',
      })
      return () => controls.stop()
    }
  }, [isScoreInView, scoreCount])

  const { scrollYProgress } = useScroll({
    target: journalRef,
    offset: ['center 65%', 'center 40%'],
  })

  useMotionValueEvent(scrollYProgress, 'change', (latest) => {
    setIsJournalOpen(latest > 0.5)
  })

  return (
    <section className="relative z-10 mt-32 flex w-full max-w-6xl flex-col items-center px-6">
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true, margin: '-100px' }}
        transition={{ duration: 0.5, ease: 'easeOut' }}
        className="mb-16 text-center"
      >
        <h2 className="font-serif text-3xl font-normal text-[#c9ebd0] sm:text-4xl md:text-5xl">
          {t('features.heading')}
        </h2>
        <p className="mx-auto mt-4 max-w-2xl text-lg text-[#c8c5d0]">
          {t('features.subheading')}
        </p>
      </motion.div>

      <div className="grid w-full auto-rows-85 grid-cols-1 gap-6 md:grid-cols-3">
        <motion.div
          ref={chatCardRef}
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, margin: '-220px' }}
          transition={{ duration: 0.5, ease: 'easeOut' }}
          className="md:col-span-2"
        >
          <Card className="group relative flex h-full flex-col justify-between overflow-hidden border border-white/5 bg-[rgba(197,192,254,0.02)] p-6 backdrop-blur-xl md:p-8">
            <div className="absolute -right-20 -top-20 h-64 w-64 rounded-full bg-[#c5c0fe] opacity-10 blur-[60px] transition-opacity group-hover:opacity-20" />
            <div>
              <div className="mb-3 flex h-10 w-10 items-center justify-center rounded-xl bg-white/5 text-[#c5c0fe]">
                <MessageSquare className="h-5 w-5" />
              </div>
              <h3 className="font-serif text-2xl text-[#c9ebd0]">
                {t('features.chatTitle')}
              </h3>
              <p className="mt-2 max-w-md text-sm text-[#c8c5d0]/70">
                {t('features.chatDesc')}
              </p>
            </div>

            <div className="pointer-events-none absolute -bottom-6 right-2 sm:right-6 w-36 sm:w-48 select-none opacity-20 transition-all duration-700 ease-out group-hover:opacity-40 group-hover:scale-105">
              <div className="absolute inset-0 bg-[radial-gradient(circle,rgba(197,192,254,0.25)_0%,transparent_70%)] blur-xl" />
              <img
                src="/avatar-coach-ss.png"
                alt="Soul Coach Illustration"
                className="relative z-10 w-full h-auto object-contain drop-shadow-[0_10px_25px_rgba(197,192,254,0.15)]"
              />
            </div>

            <div className="relative z-10 mt-4 flex flex-col gap-2 max-w-sm sm:max-w-md opacity-50 grayscale transition-all group-hover:opacity-100 group-hover:grayscale-0">
              <div className="self-end rounded-2xl rounded-tr-sm bg-[#e9c349]/20 px-4 py-2 text-xs text-[#e9c349]">
                {t('features.chatExampleUser')}
              </div>
              {isAiTyping ? (
                <div className="flex w-fit items-center gap-1.5 self-start rounded-2xl rounded-tl-sm bg-white/5 px-4 py-2.5">
                  <span className="h-1.5 w-1.5 animate-bounce rounded-full bg-[#c9ebd0]/80 [animation-delay:0ms]" />
                  <span className="h-1.5 w-1.5 animate-bounce rounded-full bg-[#c9ebd0]/80 [animation-delay:150ms]" />
                  <span className="h-1.5 w-1.5 animate-bounce rounded-full bg-[#c9ebd0]/80 [animation-delay:300ms]" />
                </div>
              ) : (
                <motion.div
                  initial={{ opacity: 0, y: 6 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.35, ease: 'easeOut' }}
                  className="self-start rounded-2xl rounded-tl-sm bg-white/5 px-4 py-2 text-xs text-[#c9ebd0]"
                >
                  {t('features.chatExampleAi')}
                </motion.div>
              )}
            </div>
          </Card>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, margin: '-220px' }}
          transition={{ duration: 0.5, delay: 0.1, ease: 'easeOut' }}
          className="md:row-span-2"
        >
          <Card className="group relative flex h-full flex-col overflow-hidden border border-white/5 bg-[rgba(197,192,254,0.02)] p-6 backdrop-blur-xl md:p-8">
            <div className="absolute inset-0 z-0 flex items-center justify-center overflow-hidden bg-[#001809]">
              <div className="relative flex h-64 w-64 items-center justify-center">
                <motion.div
                  animate={{
                    scale: [1, 1, 1.35, 1.35, 1],
                    opacity: [1, 1, 0, 0, 1],
                  }}
                  transition={{
                    duration: 8,
                    repeat: Infinity,
                    times: [0, 0.35, 0.5, 0.85, 1],
                    ease: 'easeInOut',
                  }}
                  className="absolute inset-0 flex items-center justify-center will-change-transform"
                >
                  <div className="absolute h-48 w-48 rounded-full border border-white/10 border-t-white/40 animate-[spin_8s_linear_infinite]" />
                  <div className="absolute h-36 w-36 rounded-full border border-[#c5c0fe]/20 border-b-[#c5c0fe]/60 animate-[spin_6s_linear_infinite_reverse]" />
                  <div className="absolute h-24 w-24 rounded-full border border-[#e9c349]/10 border-l-[#e9c349]/80 animate-[spin_4.5s_linear_infinite]" />
                  <div className="absolute h-12 w-12 rounded-full bg-[#e9c349]/20 blur-md animate-pulse" />
                </motion.div>

                <motion.div
                  animate={{
                    scale: [0.8, 0.8, 1, 1, 0.8],
                    opacity: [0, 0, 1, 1, 0],
                  }}
                  transition={{
                    duration: 8,
                    repeat: Infinity,
                    times: [0, 0.35, 0.5, 0.85, 1],
                    ease: 'easeInOut',
                  }}
                  className="absolute flex h-32 w-32 items-center justify-center rounded-full border border-[#e9c349]/40 bg-[rgba(233,195,73,0.15)] text-[#e9c349] shadow-[0_0_40px_rgba(233,195,73,0.3)] backdrop-blur-md will-change-transform"
                >
                  <UserCircle className="h-16 w-16 stroke-[1.2]" />
                </motion.div>
              </div>
            </div>
            <div className="absolute inset-0 z-0 bg-linear-to-b from-transparent via-transparent to-[#001809]/90" />
            <div className="relative z-10 flex h-full flex-col justify-end">
              <div className="mb-3 flex h-10 w-10 items-center justify-center rounded-xl bg-white/10 text-white backdrop-blur-md">
                <UserCircle className="h-5 w-5" />
              </div>
              <h3 className="font-serif text-2xl text-[#c9ebd0]">
                {t('features.avatarTitle')}
              </h3>
              <p className="mt-2 text-sm text-[#c8c5d0]/70">
                {t('features.avatarDesc')}
              </p>
            </div>
          </Card>
        </motion.div>

        <motion.div
          ref={scoreRef}
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, margin: '-220px' }}
          transition={{ duration: 0.5, delay: 0.2, ease: 'easeOut' }}
        >
          <Card className="group relative flex h-full flex-col justify-between overflow-hidden border border-[#e9c349]/20 bg-[rgba(233,195,73,0.02)] p-6 transition-colors hover:bg-[rgba(233,195,73,0.05)] backdrop-blur-xl md:p-8">
            <div>
              <div className="mb-3 flex h-10 w-10 items-center justify-center rounded-xl bg-[#e9c349]/10 text-[#e9c349]">
                <Target className="h-5 w-5" />
              </div>
              <h3 className="font-serif text-xl text-[#e9c349]">
                {t('features.scoreTitle')}
              </h3>
              <p className="mt-2 text-sm text-[#c8c5d0]/70">
                {t('features.scoreDesc')}
              </p>
            </div>

            <div className="mt-8 flex flex-col gap-3">
              <div className="flex items-end gap-1">
                <motion.span className="font-serif text-5xl leading-none text-[#e9c349] tabular-nums">
                  {roundedScore}
                </motion.span>
                <span className="font-serif text-xl leading-none text-[#e9c349]/60 mb-1">
                  %
                </span>
              </div>
              <div className="h-1.5 w-full overflow-hidden rounded-full bg-[#e9c349]/10">
                <motion.div
                  initial={{ width: 0 }}
                  whileInView={{ width: '87%' }}
                  viewport={{ once: true }}
                  transition={{ duration: 1.5, delay: 0.5, ease: 'easeOut' }}
                  className="h-full rounded-full bg-[#e9c349] shadow-[0_0_10px_rgba(233,195,73,0.5)]"
                />
              </div>
            </div>
          </Card>
        </motion.div>

        <motion.div
          ref={journalRef}
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, margin: '-220px' }}
          transition={{ duration: 0.5, delay: 0.3, ease: 'easeOut' }}
        >
          <Card
            data-open={isJournalOpen}
            className="group relative flex h-full flex-col justify-between overflow-hidden border border-white/5 bg-[rgba(197,192,254,0.02)] p-6 backdrop-blur-xl md:p-8"
          >
            <div>
              <div className="mb-3 flex h-10 w-10 items-center justify-center rounded-xl bg-white/5 text-[#c9ebd0]">
                <BookOpen className="h-5 w-5" />
              </div>
              <h3 className="font-serif text-xl text-[#c9ebd0]">
                {t('features.journalTitle')}
              </h3>
              <p className="mt-2 text-sm text-[#c8c5d0]/70">
                {t('features.journalDesc')}
              </p>
            </div>

            <div className="mt-8 relative flex h-24 w-full items-center justify-center">
              <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
                <div className="h-16 w-16 rounded-full bg-[#c9ebd0]/0 blur-xl transition-all duration-700 ease-out md:group-hover:scale-150 md:group-hover:bg-[#c9ebd0]/15 max-md:group-data-[open=true]:scale-150 max-md:group-data-[open=true]:bg-[#c9ebd0]/15" />
              </div>

              <motion.div
                animate={{ y: [-2, 2, -2] }}
                transition={{
                  duration: 4,
                  repeat: Infinity,
                  ease: 'easeInOut',
                }}
                className="relative z-10 flex items-center justify-center [perspective:600px]"
              >
                <div className="relative h-16 w-12 [transform:rotateX(55deg)] transition-transform duration-700 ease-out md:group-hover:[transform:translateX(22px)_rotateX(42deg)] max-md:group-data-[open=true]:[transform:translateX(22px)_rotateX(42deg)] [transform-style:preserve-3d]">
                  <div className="absolute inset-0 flex flex-col justify-center gap-1.5 rounded-r-md rounded-l-[2px] border border-[#c9ebd0]/30 border-b-2 border-b-[#c9ebd0]/50 bg-[#001809] px-2.5 shadow-[0_12px_20px_rgba(0,0,0,0.6)] transition-colors duration-500 md:group-hover:border-[#c9ebd0]/80 md:group-hover:shadow-[0_14px_25px_rgba(201,235,208,0.15)] max-md:group-data-[open=true]:border-[#c9ebd0]/80 max-md:group-data-[open=true]:shadow-[0_14px_25px_rgba(201,235,208,0.15)]">
                    <div className="h-[1px] w-full bg-[#c9ebd0]/40" />
                    <div className="h-[1px] w-4/5 bg-[#c9ebd0]/30" />
                    <div className="h-[1px] w-full bg-[#c9ebd0]/40" />
                    <div className="h-[1px] w-2/3 bg-[#c9ebd0]/30" />
                  </div>

                  <div className="absolute inset-0 origin-left rounded-r-md rounded-l-[2px] border border-[#c9ebd0]/40 border-b-2 border-b-[#c9ebd0]/60 bg-[#03200f] transition-all duration-700 ease-out md:group-hover:border-[#c9ebd0]/90 md:group-hover:[transform:rotateY(-155deg)] max-md:group-data-[open=true]:border-[#c9ebd0]/90 max-md:group-data-[open=true]:[transform:rotateY(-155deg)] [transform-style:preserve-3d]">
                    <div className="absolute inset-y-0 left-1.5 w-[1px] bg-[#c9ebd0]/20" />
                    <div className="flex h-full w-full items-center justify-center pl-1">
                      <div className="h-3.5 w-3.5 rounded-full border border-[#e9c349]/50" />
                    </div>
                  </div>
                </div>

                <Feather className="absolute -right-8 -top-2 h-5 w-5 translate-x-2 -translate-y-2 rotate-12 stroke-[1.5] text-[#e9c349] opacity-0 transition-all duration-500 delay-150 ease-out md:group-hover:translate-x-0 md:group-hover:translate-y-0 md:group-hover:rotate-0 md:group-hover:opacity-100 max-md:group-data-[open=true]:translate-x-0 max-md:group-data-[open=true]:translate-y-0 max-md:group-data-[open=true]:rotate-0 max-md:group-data-[open=true]:opacity-100" />
              </motion.div>
            </div>
          </Card>
        </motion.div>
      </div>
    </section>
  )
}
