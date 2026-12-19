import { createFileRoute, Link, useNavigate } from '@tanstack/react-router'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import {
  ArrowRight,
  PenLine,
  Activity,
  Sparkles,
  Crown,
  HelpCircle,
} from 'lucide-react'
import { motion } from 'motion/react'
import { authClient } from '@/lib/auth-client'
import { useEffect, useState } from 'react'
import { OnboardingReveal } from '@/components/dashboard/OnboardingReveal'
import { GuidedTour } from '@/components/dashboard/GuidedTour'
import { DashboardHeader } from '@/components/dashboard/DashboardHeader'
import { toast } from 'sonner'
import { DashboardBottomNav } from '@/components/layout/DashboardBottomNav'
import { useUserStore } from '@/store/userStore'
import { PwaPrompt } from '#/components/layout/PwaPrompt'
import { NotificationPrompt } from '@/components/layout/NotificationPrompt'
import { useTranslation } from 'react-i18next'
import { WeeklySynthesisCard } from '@/components/dashboard/WeeklySynthesisCard'
import { SoulLoader } from '@/components/ui/soul-loader'
import { getLocalizedInsight } from '@/lib/archetypes'

export const Route = createFileRoute('/dashboard')({
  component: DashboardPage,
})

type ExtendedUser = {
  id: string
  name: string
  type?: string | null
  insight?: string | null
  avatarSeed?: string | null
  scores?: string | null
  gender?: string | null
  isAdmin?: boolean
  plan?: string | null
}

export const isAvatarGenerated = (seed?: string | null): boolean => {
  if (!seed) return false
  return (
    seed.startsWith('http://') ||
    seed.startsWith('https://') ||
    seed.startsWith('/')
  )
}

function ScrambleText({ text }: { text: string }) {
  const [display, setDisplay] = useState('----')

  useEffect(() => {
    if (!text) return

    let iterations = 0
    let interval: NodeJS.Timeout

    const timeout = setTimeout(() => {
      interval = setInterval(() => {
        setDisplay(
          text
            .split('')
            .map((_, index) => {
              if (index < Math.floor(iterations)) {
                return text[index]
              }
              return String.fromCharCode(65 + Math.floor(Math.random() * 26))
            })
            .join(''),
        )

        if (iterations >= text.length) {
          clearInterval(interval)
          setDisplay(text)
        }

        iterations += 0.15
      }, 50)
    }, 800)

    return () => {
      clearTimeout(timeout)
      clearInterval(interval)
    }
  }, [text])

  return (
    <span className="font-mono font-bold tracking-widest text-[#e9c349]">
      {display}
    </span>
  )
}

function DashboardPage() {
  const navigate = useNavigate()
  const { t, i18n } = useTranslation()
  const { data, isPending, refetch } = authClient.useSession()

  const storedUser = useUserStore((state: any) => state.user)
  const hasHydrated = useUserStore((state: any) => state._hasHydrated)
  const setUser = useUserStore((state: any) => state.setUser)

  const [onboardingStep, setOnboardingStep] = useState<
    'none' | 'analysis' | 'gender'
  >('none')
  const [showReveal, setShowReveal] = useState(false)
  const [showTour, setShowTour] = useState(false)
  const [gender, setGender] = useState<'male' | 'female' | ''>('')
  const [isGenerating, setIsGenerating] = useState(false)

  const user = (data?.user || storedUser) as ExtendedUser | undefined

  useEffect(() => {
    if (data?.user) {
      setUser(data.user)
    }
  }, [data?.user, setUser])

  useEffect(() => {
    refetch()
  }, [refetch])

  useEffect(() => {
    if (hasHydrated && !isPending && !data && !storedUser) {
      navigate({ to: '/login', replace: true })
    }
  }, [hasHydrated, isPending, data, storedUser, navigate])

  useEffect(() => {
    if (!user) return

    const hasSeenOnboarding =
      Boolean(user.hasSeenTour) ||
      Boolean(localStorage.getItem(`onboarding_${user.id}`))
    const hasSeenTour =
      Boolean(user.hasSeenTour) ||
      Boolean(localStorage.getItem(`guided_tour_${user.id}`))

    if (user.type && !isAvatarGenerated(user.avatarSeed)) {
      const timer = setTimeout(() => {
        setOnboardingStep('analysis')
      }, 800)
      return () => clearTimeout(timer)
    } else if (!hasSeenOnboarding && isAvatarGenerated(user.avatarSeed)) {
      setShowReveal(true)
    } else if (!hasSeenTour && isAvatarGenerated(user.avatarSeed)) {
      const timer = setTimeout(() => {
        setShowTour(true)
      }, 500)
      return () => clearTimeout(timer)
    }
  }, [user])

  useEffect(() => {
    if (onboardingStep === 'analysis') {
      const timer = setTimeout(() => {
        setOnboardingStep('gender')
      }, 5500)
      return () => clearTimeout(timer)
    }
  }, [onboardingStep])

  const storedProfile = useUserStore((state: any) => state.profile)
  const [isRecoveringProfile, setIsRecoveringProfile] = useState(false)

  const handleCompleteOnboarding = () => {
    if (user) {
      localStorage.setItem(`onboarding_${user.id}`, 'true')
    }
    setShowReveal(false)
    if (
      user &&
      !user.hasSeenTour &&
      !localStorage.getItem(`guided_tour_${user.id}`)
    ) {
      setTimeout(() => setShowTour(true), 300)
    }
  }

  const handleCompleteTour = () => {
    if (user) {
      localStorage.setItem(`onboarding_${user.id}`, 'true')
      localStorage.setItem(`guided_tour_${user.id}`, 'true')
      void authClient.updateUser({ hasSeenTour: true } as any)
    }
    setShowTour(false)
  }

  useEffect(() => {
    if (!user || user.type || isRecoveringProfile) return

    let recoveredProfile: any = null
    try {
      const saved = localStorage.getItem('soultype_quiz_profile')
      if (saved) {
        const parsed = JSON.parse(saved)
        if (parsed?.type) recoveredProfile = parsed
      }
    } catch (e) {
      console.error('Failed to read saved quiz profile:', e)
    }

    if (!recoveredProfile?.type && storedProfile?.type) {
      recoveredProfile = storedProfile
    }

    if (recoveredProfile?.type) {
      setIsRecoveringProfile(true)
      authClient
        .updateUser({
          type: recoveredProfile.type,
          scores: recoveredProfile.scores
            ? JSON.stringify(recoveredProfile.scores)
            : undefined,
        } as any)
        .then(async () => {
          await refetch()
        })
        .catch((err) => {
          console.error('Failed to auto-recover quiz profile:', err)
        })
        .finally(() => {
          setIsRecoveringProfile(false)
        })
    }
  }, [user, isRecoveringProfile, storedProfile, refetch])

  const handleGenerateCoach = async () => {
    if (!gender || !user || !user.type) return

    setIsGenerating(true)

    try {
      const setupUrl = import.meta.env.PROD
        ? '/users/setup'
        : 'https://selfmap-bck.onrender.com/users/setup'

      const res = await fetch(setupUrl, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-user-lang': i18n.language || 'fr',
        },
        credentials: 'include',
        body: JSON.stringify({
          mbtiType: user.type,
          gender: gender,
          lang: i18n.language || 'fr',
        }),
      })

      if (!res.ok) {
        const errorText = await res.text()
        throw new Error(`HTTP ${res.status}: ${errorText}`)
      }

      await refetch()
      setOnboardingStep('none')
      setShowReveal(true)
    } catch (err: any) {
      console.error('Coach generation error:', err)
      toast.error(t('dashboard.coachGenError'))
    } finally {
      setIsGenerating(false)
    }
  }

  if ((isPending && !storedUser) || (!hasHydrated && !storedUser)) {
    return <SoulLoader fullScreen />
  }

  if (!user) return null

  if (!user.type) {
    if (isRecoveringProfile) {
      return (
        <SoulLoader
          fullScreen
          size="lg"
          label={t('test.analyzing')}
          sublabel={t('test.analyzingDesc')}
        />
      )
    }

    return (
      <div className="flex h-screen flex-col items-center justify-center bg-[#001809] p-6 text-center text-[#c9ebd0]">
        <h1 className="mb-4 font-serif text-3xl font-normal text-[#e9c349]">
          {t('dashboard.profileIncomplete')}
        </h1>
        <p className="mb-8 text-[#c8c5d0]/70">
          {t('dashboard.profileIncompleteDesc')}
        </p>
        <Button
          asChild
          className="rounded-full bg-[#e9c349] px-8 py-6 font-bold text-[#001809] hover:bg-[#e9c349]/90"
        >
          <Link to="/test">{t('dashboard.takeTest')}</Link>
        </Button>
      </div>
    )
  }

  return (
    <div className="flex h-dvh flex-col bg-[#001809] text-[#c9ebd0] font-sans relative overflow-hidden">
      {onboardingStep === 'analysis' && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#001809]/95 backdrop-blur-xl px-4">
          <div className="w-full max-w-md rounded-[2rem] border border-white/10 bg-[#032110] p-10 shadow-2xl relative overflow-hidden flex flex-col items-center text-center">
            <h3 className="mb-8 text-xs font-bold uppercase tracking-widest text-[#c8c5d0]">
              {t('dashboard.psychologicalArchitecture')}
            </h3>
            <p className="text-sm leading-relaxed text-[#c8c5d0]/90 mb-6">
              {t('dashboard.dominantStructurePrefix')} <br />
              <span className="text-4xl mt-6 mb-6 block">
                <ScrambleText text={user.type} />
              </span>
              {t('dashboard.dominantStructureSuffix')}
            </p>
            <Button
              onClick={() => setOnboardingStep('gender')}
              className="rounded-full bg-[#e9c349] px-6 py-2 text-xs font-bold text-[#001809] hover:bg-[#e9c349]/90 transition-transform active:scale-95"
            >
              {t('dashboard.continue')}
            </Button>
          </div>
        </div>
      )}

      {onboardingStep === 'gender' && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#001809]/90 backdrop-blur-md px-4">
          <div className="w-full max-w-md rounded-[2rem] border border-white/10 bg-[#032110] p-8 shadow-2xl relative overflow-hidden">
            {isGenerating ? (
              <div className="py-6">
                <SoulLoader
                  size="md"
                  sublabel={t('dashboard.summoningCoach')}
                />
              </div>
            ) : (
              <>
                <h2 className="mb-4 font-serif text-2xl font-normal text-[#e9c349]">
                  {t('dashboard.initializeCoach')}
                </h2>
                <div className="mb-8 flex gap-3">
                  {['male', 'female'].map((g) => (
                    <button
                      key={g}
                      onClick={() => setGender(g as any)}
                      className={`flex-1 rounded-2xl border py-4 text-sm font-medium transition-all ${
                        gender === g
                          ? 'border-[#e9c349] bg-[#e9c349]/10 text-[#e9c349]'
                          : 'border-white/10 bg-white/5 text-[#c8c5d0] hover:bg-white/10'
                      }`}
                    >
                      {g === 'male'
                        ? t('dashboard.male')
                        : t('dashboard.female')}
                    </button>
                  ))}
                </div>
                <Button
                  onClick={handleGenerateCoach}
                  disabled={!gender || isGenerating}
                  className="w-full rounded-full bg-[#e9c349] h-12 text-[#001809] font-bold text-sm tracking-wider hover:bg-[#e9c349]/90 transition-transform active:scale-95 disabled:opacity-50"
                >
                  {t('dashboard.continue')}
                </Button>
              </>
            )}
          </div>
        </div>
      )}

      {showReveal && isAvatarGenerated(user.avatarSeed) && (
        <OnboardingReveal
          avatarUrl={user.avatarSeed!}
          onComplete={handleCompleteOnboarding}
        />
      )}

      {showTour && !showReveal && onboardingStep === 'none' && (
        <GuidedTour onComplete={handleCompleteTour} />
      )}

      <DashboardHeader user={user} />

      <main className="flex-1 overflow-y-auto px-6 pb-32 pt-6">
        <div className="mx-auto flex w-full max-w-2xl flex-col gap-6">
          <motion.div
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.4, ease: 'easeOut' }}
            className="flex items-end justify-between px-2"
          >
            <div className="min-w-0 pr-3">
              <h2 className="text-[10px] font-bold uppercase tracking-[0.2em] text-[#e9c349] mb-1">
                {t('dashboard.innerSanctuary')}
              </h2>
              <h1 className="font-serif text-3xl font-normal text-[#c9ebd0] md:text-4xl truncate">
                {t('dashboard.greeting', { name: user.name })}
              </h1>
            </div>
            <div className="flex shrink-0 items-center gap-2">
              <button
                type="button"
                onClick={() => setShowTour(true)}
                aria-label="Replay tour"
                className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-white/10 bg-white/5 text-[#c8c5d0]/70 transition-colors hover:border-[#e9c349]/40 hover:text-[#e9c349]"
              >
                <HelpCircle className="h-4 w-4" />
              </button>
              <span className="inline-flex shrink-0 items-center justify-center whitespace-nowrap rounded-full border border-[#e9c349]/30 bg-[#e9c349]/10 px-4 py-1.5 text-xs font-bold tracking-widest text-[#e9c349]">
                {user.type}
              </span>
            </div>
          </motion.div>

          <motion.div
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.45, delay: 0.06, ease: 'easeOut' }}
          >
            <Card
              data-tour="coach-card"
              className="relative overflow-hidden border border-white/5 bg-linear-to-b from-[rgba(233,195,73,0.05)] to-transparent p-6 text-center backdrop-blur-xl shadow-xl rounded-[2rem] md:p-10"
            >
              <div className="mx-auto mb-8 h-36 w-36 overflow-hidden rounded-full border border-[#e9c349]/20 bg-[#c8c5d0]/5 shadow-[0_0_40px_rgba(233,195,73,0.15)] flex items-center justify-center md:h-48 md:w-48">
                <img
                  src={
                    isAvatarGenerated(user.avatarSeed)
                      ? user.avatarSeed!
                      : '/avatar-coach.png'
                  }
                  alt="Coach Avatar"
                  className="h-full w-full object-cover opacity-90 mix-blend-luminosity transition-transform hover:scale-105 duration-500"
                  onError={(e) => {
                    e.currentTarget.src = '/avatar-coach.png'
                  }}
                />
              </div>

              <div className="mx-auto max-w-[85%] mb-8 inline-block rounded-2xl rounded-tl-sm border border-white/10 bg-white/5 px-5 py-4 text-sm text-[#c8c5d0] shadow-lg backdrop-blur-md md:text-base">
                {t('dashboard.coachPrompt')}
              </div>

              <Button
                asChild
                className="mx-auto w-full max-w-md rounded-full bg-[#e9c349] h-14 text-[#001809] font-bold text-sm tracking-wider hover:bg-[#e9c349]/90 transition-transform active:scale-95 flex items-center justify-center gap-2 shadow-[0_0_20px_rgba(233,195,73,0.2)]"
              >
                <Link to="/chat">
                  {t('dashboard.startReflection')}{' '}
                  <ArrowRight className="h-4 w-4" />
                </Link>
              </Button>
            </Card>
          </motion.div>

          <motion.div
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.45, delay: 0.12, ease: 'easeOut' }}
            data-tour="weekly-synthesis"
          >
            <WeeklySynthesisCard user={user} />
          </motion.div>

          <motion.div
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.45, delay: 0.18, ease: 'easeOut' }}
            data-tour="quick-actions"
            className="grid grid-cols-2 gap-4"
          >
            <Link to="/journal">
              <Card className="group flex h-full flex-col items-center justify-center p-6 border border-white/5 bg-[rgba(197,192,254,0.02)] hover:-translate-y-1 hover:bg-[rgba(233,195,73,0.05)] transition-all duration-300 rounded-[1.5rem] cursor-pointer">
                <div className="mb-4 rounded-full bg-white/5 p-4 group-hover:bg-[#e9c349]/10 transition-colors">
                  <PenLine className="h-7 w-7 text-[#c8c5d0] group-hover:text-[#e9c349]" />
                </div>
                <span className="text-sm font-bold text-[#c8c5d0] group-hover:text-[#e9c349]">
                  {t('dashboard.quickJournal')}
                </span>
              </Card>
            </Link>

            <Link to="/profile">
              <Card className="group flex h-full flex-col items-center justify-center p-6 border border-white/5 bg-[rgba(197,192,254,0.02)] hover:-translate-y-1 hover:bg-[rgba(233,195,73,0.05)] transition-all duration-300 rounded-[1.5rem] cursor-pointer">
                <div className="mb-4 rounded-full bg-white/5 p-4 group-hover:bg-[#e9c349]/10 transition-colors">
                  <Activity className="h-7 w-7 text-[#c8c5d0] group-hover:text-[#e9c349]" />
                </div>
                <span className="text-sm font-bold text-[#c8c5d0] group-hover:text-[#e9c349]">
                  {t('dashboard.soulMap')}
                </span>
              </Card>
            </Link>
          </motion.div>

          {user.plan !== 'PRO' && (
            <Link to="/subscription">
              <Card className="group relative overflow-hidden border border-[#e9c349]/30 bg-linear-to-r from-[#e9c349]/10 via-[rgba(197,192,254,0.03)] to-[#032110] p-5 shadow-xl backdrop-blur-xl rounded-[1.5rem] transition-all hover:border-[#e9c349]/60 hover:shadow-[0_0_25px_rgba(233,195,73,0.15)] cursor-pointer">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[#e9c349]/20 text-[#e9c349]">
                      <Crown className="h-5 w-5" />
                    </div>
                    <div>
                      <div className="flex items-center gap-2">
                        <h4 className="font-serif text-base font-bold text-[#e9c349]">
                          {t('dashboard.sanctuaryPromoTitle')}
                        </h4>
                        <span className="rounded-full bg-[#e9c349] px-2 py-0.5 text-[9px] font-extrabold uppercase text-[#001809]">
                          {t('dashboard.upgrade')}
                        </span>
                      </div>
                      <p className="text-xs text-[#c8c5d0]/70">
                        {t('dashboard.sanctuaryPromoSubtitle')}
                      </p>
                    </div>
                  </div>
                  <ArrowRight className="h-5 w-5 text-[#e9c349] transition-transform group-hover:translate-x-1" />
                </div>
              </Card>
            </Link>
          )}

          <Card className="flex flex-col justify-center border border-white/5 bg-[rgba(197,192,254,0.02)] backdrop-blur-xl p-6 shadow-lg rounded-[1.5rem]">
            <div className="flex items-center gap-2 mb-4">
              <Sparkles className="h-5 w-5 text-[#e9c349]" />
              <h3 className="font-serif text-xl text-[#c9ebd0]">
                {t('dashboard.dailyInsight')}
              </h3>
            </div>
            <p className="text-base text-[#c8c5d0]/80 italic mb-6 leading-relaxed">
              "{getLocalizedInsight(user.insight, user.type, i18n.language)}"
            </p>
            <Link
              to="/profile"
              className="text-xs font-bold tracking-wider text-[#e9c349] hover:opacity-80 transition-opacity"
            >
              {t('dashboard.readAnalysis')}
            </Link>
          </Card>
        </div>
      </main>
      <PwaPrompt />
      <NotificationPrompt user={user} />
      <DashboardBottomNav />
    </div>
  )
}
