import { createFileRoute, Link, useNavigate } from '@tanstack/react-router'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { DimensionBar } from '@/components/profile/DimensionBar'
import { CalibrationScore } from '@/components/profile/CalibrationScore'
import { authClient } from '@/lib/auth-client'
import { useUserStore } from '@/store/userStore'
import { useEffect, useState } from 'react'
import { SoulLoader } from '@/components/ui/soul-loader'
import { useTranslation } from 'react-i18next'
import { getLocalizedInsight } from '@/lib/archetypes'
import { ShareMbtiCardButton } from '@/components/profile/ShareMbtiCardButton'

export const Route = createFileRoute('/profile')({
  component: ProfilePage,
})

type ExtendedUser = {
  id: string
  name: string
  type?: string | null
  insight?: string | null
  avatarSeed?: string | null
  scores?: string | null
  calibrationScore?: number
  plan?: string | null
}

function ProfilePage() {
  const navigate = useNavigate()
  const { t, i18n } = useTranslation()
  const { data, isPending, refetch } = authClient.useSession()
  const storedUser = useUserStore((state: any) => state.user)
  const hasHydrated = useUserStore((state: any) => state._hasHydrated)
  const [currentCalibration, setCurrentCalibration] = useState(0)

  useEffect(() => {
    refetch()
  }, [refetch])

  useEffect(() => {
    if (hasHydrated && !isPending && !data && !storedUser) {
      navigate({ to: '/login', replace: true })
    }
  }, [hasHydrated, isPending, data, storedUser, navigate])

  const profile = (data?.user || storedUser) as ExtendedUser | undefined

  useEffect(() => {
    if (profile?.id) {
      const savedScore = localStorage.getItem(`calibration_${profile.id}`)
      if (savedScore) {
        setCurrentCalibration(Number(savedScore))
      } else if (profile.calibrationScore) {
        setCurrentCalibration(profile.calibrationScore)
      }
    }
  }, [profile?.id, profile?.calibrationScore])

  if ((isPending && !storedUser) || (!hasHydrated && !storedUser)) {
    return <SoulLoader fullScreen />
  }

  if (!profile || !profile.type) {
    return (
      <div className="flex h-screen flex-col items-center justify-center bg-[#001809] p-6 text-center text-[#c9ebd0]">
        <h1 className="mb-4 font-serif text-3xl font-normal text-[#e9c349]">
          {t('profile.profileIncomplete')}
        </h1>
        <p className="mb-8 text-[#c8c5d0]/70">{t('profile.takeTest')}</p>
        <Button
          asChild
          className="rounded-full bg-[#e9c349] px-8 py-6 font-bold text-[#001809] hover:bg-[#e9c349]/90"
        >
          <Link to="/test">{t('dashboard.takeTest')}</Link>
        </Button>
      </div>
    )
  }

  let scores: {
    E: number
    I: number
    S: number
    N: number
    T: number
    F: number
    J: number
    P: number
    A?: number
    Turbulent?: number
  } = { E: 50, I: 50, S: 50, N: 50, T: 50, F: 50, J: 50, P: 50 }
  if (profile.scores) {
    try {
      scores = JSON.parse(profile.scores)
    } catch (e) {
      console.error('Error parsing scores')
    }
  }

  return (
    <div className="relative flex min-h-dvh flex-col overflow-x-clip bg-[#001809] font-sans text-[#c9ebd0]">
      <div className="pointer-events-none absolute -right-20 top-24 z-0 h-125 w-125 rounded-full bg-[#c5c0fe] opacity-10 blur-[80px]" />

      <header
        style={{
          paddingTop:
            'max(1.75rem, calc(env(safe-area-inset-top, 0px) + 1.25rem))',
        }}
        className="sticky top-0 z-40 flex-none flex items-center justify-center border-b border-white/5 bg-[#001809] px-6 pb-4"
      >
        <h1 className="font-serif text-2xl font-normal tracking-tight text-[#e9c349]">
          {t('profile.title')}
        </h1>
      </header>

      <main className="relative z-10 flex-1 px-6 pb-32">
        <div className="mt-8 flex flex-col items-center">
          <div className="flex h-32 w-32 items-center justify-center overflow-hidden rounded-full border border-white/10 bg-[rgba(197,192,254,0.05)] shadow-[0_0_30px_rgba(197,192,254,0.1)]">
            <img
              src={
                profile.avatarSeed &&
                (profile.avatarSeed.startsWith('http://') ||
                  profile.avatarSeed.startsWith('https://') ||
                  profile.avatarSeed.startsWith('/'))
                  ? profile.avatarSeed
                  : '/avatar-coach.png'
              }
              alt="User Avatar"
              className="h-full w-full object-cover opacity-90"
              onError={(e) => {
                e.currentTarget.src = '/avatar-coach.png'
              }}
            />
          </div>
          <h2 className="mt-6 font-serif text-4xl font-normal tracking-tight text-[#c9ebd0]">
            {profile.type}
          </h2>
          <span className="mt-2 rounded-full border border-[#e9c349]/30 bg-[#e9c349]/10 px-4 py-1 text-xs font-bold uppercase tracking-widest text-[#e9c349]">
            {profile.name}
          </span>
          <div className="mt-3 flex items-center gap-2">
            <span className="rounded-full border border-white/10 bg-white/5 px-3 py-1 text-xs text-[#c8c5d0]">
              {t('profile.plan')}{' '}
              {profile.plan === 'PRO' ? (
                <span className="font-bold text-[#e9c349]">
                  Sanctuary PRO 👑
                </span>
              ) : profile.plan === 'BETA' ? (
                <span className="font-bold text-[#c5c0fe]">
                  Founding Member BETA
                </span>
              ) : (
                <span className="text-[#c8c5d0]/70">Free</span>
              )}
            </span>
            <Link
              to="/subscription"
              className="text-xs font-semibold text-[#e9c349] underline-offset-4 hover:underline"
            >
              {profile.plan === 'PRO'
                ? t('profile.manage')
                : t('profile.upgrade')}
            </Link>
          </div>
          <div className="mt-5 flex w-full max-w-xs flex-col gap-2.5">
            <ShareMbtiCardButton
              type={profile.type}
              scores={scores}
              userName={profile.name}
            />
            <Button
              asChild
              variant="outline"
              className="h-11 w-full rounded-full border border-[#e9c349]/25 bg-[#e9c349]/[0.06] text-xs font-semibold text-[#e9c349] hover:bg-[#e9c349]/15"
            >
              <Link to="/compatibility">
                {i18n.language.startsWith('fr')
                  ? 'Tester ma compatibilité MBTI'
                  : 'Test my MBTI compatibility'}
              </Link>
            </Button>
            <Button
              asChild
              variant="outline"
              className="h-11 w-full rounded-full border border-white/10 bg-white/[0.03] text-xs font-semibold text-[#c9ebd0] hover:bg-white/[0.08]"
            >
              <Link to="/discover">
                {i18n.language.startsWith('fr')
                  ? 'Explorer les 16 archétypes'
                  : 'Explore all 16 archetypes'}
              </Link>
            </Button>
          </div>
        </div>

        <Card className="mt-10 rounded-[2rem] border border-white/5 bg-[rgba(197,192,254,0.02)] p-6 shadow-xl backdrop-blur-xl">
          <h3 className="mb-6 font-serif text-xl text-[#c9ebd0]">
            {t('profile.cognitiveMapping')}
          </h3>
          <div className="flex flex-col gap-6">
            <DimensionBar
              leftLabel={t('profile.extraverted')}
              rightLabel={t('profile.introverted')}
              leftValue={scores.E}
              rightValue={scores.I}
              colorClass="bg-[#e9c349] shadow-[0_0_10px_#e9c349]"
            />
            <DimensionBar
              leftLabel={t('profile.sensing')}
              rightLabel={t('profile.intuition')}
              leftValue={scores.S}
              rightValue={scores.N}
              colorClass="bg-[#c5c0fe] shadow-[0_0_10px_#c5c0fe]"
            />
            <DimensionBar
              leftLabel={t('profile.thinking')}
              rightLabel={t('profile.feeling')}
              leftValue={scores.T}
              rightValue={scores.F}
              colorClass="bg-[#c9ebd0] shadow-[0_0_10px_#c9ebd0]"
            />
            <DimensionBar
              leftLabel={t('profile.judging')}
              rightLabel={t('profile.perceiving')}
              leftValue={scores.J}
              rightValue={scores.P}
              colorClass="bg-[#ffb4ab] shadow-[0_0_10px_#ffb4ab]"
            />
            {typeof scores.A === 'number' &&
              typeof scores.Turbulent === 'number' && (
                <DimensionBar
                  leftLabel={t('profile.assertive')}
                  rightLabel={t('profile.turbulent')}
                  leftValue={scores.A}
                  rightValue={scores.Turbulent}
                  colorClass="bg-[#7dd3fc] shadow-[0_0_10px_#7dd3fc]"
                />
              )}
          </div>
        </Card>

        <div className="mt-6 flex flex-col gap-6">
          <CalibrationScore score={currentCalibration} />

          <Card className="rounded-[2rem] border border-white/5 bg-[rgba(197,192,254,0.02)] p-6 shadow-xl backdrop-blur-xl">
            <h3 className="mb-3 font-serif text-xl text-[#c9ebd0]">
              {t('profile.aiAnalysis')}
            </h3>
            <p className="text-sm italic leading-relaxed text-[#c8c5d0]">
              "
              {getLocalizedInsight(
                profile.insight,
                profile.type,
                i18n.language,
              )}
              "
            </p>
          </Card>
        </div>
      </main>
    </div>
  )
}
