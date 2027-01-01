import { createFileRoute, Link, useNavigate } from '@tanstack/react-router'
import { useState, useEffect, useRef, useCallback } from 'react'
import { motion, AnimatePresence } from 'motion/react'
import { useTranslation } from 'react-i18next'
import {
  Heart,
  Users,
  Briefcase,
  Sparkles,
  AlertCircle,
  MessageCircle,
  Share2,
  Link2,
  Download,
  X,
  ArrowLeft,
  ArrowLeftRight,
  Shuffle,
  Loader2,
  Compass,
} from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Navbar } from '@/components/home/Navbar'
import { Footer } from '@/components/home/Footer'
import { authClient } from '@/lib/auth-client'
import { useUserStore } from '@/store/userStore'
import { getArchetypeInfo } from '@/lib/archetypes'
import {
  generateCompatibilityShareCard,
  type CompatibilityRelation,
} from '@/lib/compatibilityCard'

const MBTI_TYPES = [
  'INTJ',
  'INTP',
  'ENTJ',
  'ENTP',
  'INFJ',
  'INFP',
  'ENFJ',
  'ENFP',
  'ISTJ',
  'ISFJ',
  'ESTJ',
  'ESFJ',
  'ISTP',
  'ISFP',
  'ESTP',
  'ESFP',
] as const

type CompatibilitySearch = {
  a?: string
  b?: string
  mode?: CompatibilityRelation
  na?: string
  nb?: string
}

type CompatibilityResult = {
  typeA: string
  typeB: string
  relationType: CompatibilityRelation
  lang: 'fr' | 'en'
  score: number
  headline: string
  summary: string
  synergies: string[]
  frictionPoints: string[]
  coachAdvice: string
}

function normalizeMbti(value?: string): string | undefined {
  if (!value) return undefined
  const cleaned = value.trim().toUpperCase().split('-')[0]
  return (MBTI_TYPES as readonly string[]).includes(cleaned)
    ? cleaned
    : undefined
}

function normalizeMode(value?: string): CompatibilityRelation | undefined {
  if (value === 'romantic' || value === 'friendship' || value === 'work') {
    return value
  }
  return undefined
}

export const Route = createFileRoute('/compatibility')({
  validateSearch: (search: Record<string, unknown>): CompatibilitySearch => {
    const a = typeof search.a === 'string' ? normalizeMbti(search.a) : undefined
    const b = typeof search.b === 'string' ? normalizeMbti(search.b) : undefined
    const mode =
      typeof search.mode === 'string' ? normalizeMode(search.mode) : undefined
    const na =
      typeof search.na === 'string' ? search.na.slice(0, 24) : undefined
    const nb =
      typeof search.nb === 'string' ? search.nb.slice(0, 24) : undefined
    return { a, b, mode, na, nb }
  },
  head: () => ({
    meta: [
      { title: 'MBTI Compatibility Test — SoulType AI' },
      {
        name: 'description',
        content:
          'Compare any two MBTI personality types across love, friendship, and work with Jungian cognitive analysis and a shareable SoulType compatibility card.',
      },
      { property: 'og:title', content: 'MBTI Compatibility Test — SoulType AI' },
      {
        property: 'og:description',
        content:
          'Discover your cognitive chemistry with a partner, friend, or teammate and share your custom SoulType compatibility card.',
      },
      {
        property: 'og:url',
        content: 'https://www.soultype.app/compatibility',
      },
      {
        property: 'og:image',
        content: 'https://www.soultype.app/og-image.png',
      },
    ],
    links: [
      { rel: 'canonical', href: 'https://www.soultype.app/compatibility' },
    ],
  }),
  component: CompatibilityPage,
})

function CompatibilityPage() {
  const { t, i18n } = useTranslation()
  const navigate = useNavigate()
  const search = Route.useSearch()
  const { data: sessionData } = authClient.useSession()
  const storedUser = useUserStore((state: any) => state.user)
  const user = sessionData?.user || storedUser
  const isLoggedIn = Boolean(user?.id)
  const isFr = i18n.language.toLowerCase().startsWith('fr')

  const [typeA, setTypeA] = useState<string>(search.a || 'INFJ')
  const [typeB, setTypeB] = useState<string>(search.b || 'ENFP')
  const [nameA, setNameA] = useState<string>(search.na || '')
  const [nameB, setNameB] = useState<string>(search.nb || '')
  const [relationType, setRelationType] = useState<CompatibilityRelation>(
    search.mode || 'romantic',
  )
  const [result, setResult] = useState<CompatibilityResult | null>(null)
  const [isAnalyzing, setIsAnalyzing] = useState(false)
  const [hasPrefilledUser, setHasPrefilledUser] = useState(false)

  const [cardModalOpen, setCardModalOpen] = useState(false)
  const [isGeneratingCard, setIsGeneratingCard] = useState(false)
  const [cardPreviewUrl, setCardPreviewUrl] = useState<string | null>(null)
  const [cardBlob, setCardBlob] = useState<Blob | null>(null)

  const resultSectionRef = useRef<HTMLDivElement>(null)
  const autoTriggeredRef = useRef(false)

  useEffect(() => {
    if (hasPrefilledUser || search.a || !user) return
    const userMbti = normalizeMbti(user.type)
    if (userMbti) {
      setTypeA(userMbti)
      if (!search.b && userMbti === 'ENFP') {
        setTypeB('INFJ')
      }
    }
    if (!search.na && typeof user.name === 'string' && user.name.trim()) {
      setNameA(user.name.trim().split(' ')[0])
    }
    setHasPrefilledUser(true)
  }, [user, search.a, search.b, search.na, hasPrefilledUser])

  useEffect(() => {
    return () => {
      if (cardPreviewUrl) URL.revokeObjectURL(cardPreviewUrl)
    }
  }, [cardPreviewUrl])

  const runAnalysis = useCallback(
    async (
      targetA: string,
      targetB: string,
      targetMode: CompatibilityRelation,
      scrollToResult = true,
    ) => {
      setIsAnalyzing(true)
      try {
        const res = await window.fetch('/api/compatibility/analyze', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'x-user-lang': i18n.language || 'en',
          },
          body: JSON.stringify({
            typeA: targetA,
            typeB: targetB,
            relationType: targetMode,
            lang: i18n.language || 'en',
          }),
        })

        if (!res.ok) throw new Error('Compatibility request failed')

        const data = (await res.json()) as CompatibilityResult
        setResult(data)

        navigate({
          to: '/compatibility',
          search: {
            a: targetA,
            b: targetB,
            mode: targetMode,
            na: nameA.trim() || undefined,
            nb: nameB.trim() || undefined,
          },
          replace: true,
        })

        if (scrollToResult) {
          setTimeout(() => {
            resultSectionRef.current?.scrollIntoView({
              behavior: 'smooth',
              block: 'start',
            })
          }, 120)
        }
      } catch {
        toast.error(t('compatibility.errorAnalyze'))
      } finally {
        setIsAnalyzing(false)
      }
    },
    [i18n.language, nameA, nameB, navigate, t],
  )

  useEffect(() => {
    if (autoTriggeredRef.current) return
    if (search.a && search.b) {
      autoTriggeredRef.current = true
      void runAnalysis(search.a, search.b, search.mode || 'romantic', false)
    }
  }, [search.a, search.b, search.mode, runAnalysis])

  const handleSwap = () => {
    setTypeA(typeB)
    setTypeB(typeA)
    setNameA(nameB)
    setNameB(nameA)
  }

  const handleRandom = () => {
    const idxA = Math.floor(Math.random() * MBTI_TYPES.length)
    let idxB = Math.floor(Math.random() * MBTI_TYPES.length)
    if (idxB === idxA) idxB = (idxA + 5) % MBTI_TYPES.length
    setTypeA(MBTI_TYPES[idxA])
    setTypeB(MBTI_TYPES[idxB])
  }

  const buildShareUrl = () => {
    const params = new URLSearchParams()
    params.set('a', result?.typeA || typeA)
    params.set('b', result?.typeB || typeB)
    params.set('mode', result?.relationType || relationType)
    if (nameA.trim()) params.set('na', nameA.trim())
    if (nameB.trim()) params.set('nb', nameB.trim())
    return `${window.location.origin}/compatibility?${params.toString()}`
  }

  const handleCopyLink = async () => {
    try {
      await navigator.clipboard.writeText(buildShareUrl())
      toast.success(t('compatibility.linkCopied'))
    } catch {
      toast.error(t('compatibility.errorAnalyze'))
    }
  }

  const handleOpenShareCard = async () => {
    if (!result) return
    setCardModalOpen(true)
    setIsGeneratingCard(true)
    if (cardPreviewUrl) {
      URL.revokeObjectURL(cardPreviewUrl)
      setCardPreviewUrl(null)
    }
    try {
      const blob = await generateCompatibilityShareCard({
        typeA: result.typeA,
        typeB: result.typeB,
        nameA: nameA.trim() || undefined,
        nameB: nameB.trim() || undefined,
        relationType: result.relationType,
        score: result.score,
        headline: result.headline,
        synergies: result.synergies,
        language: i18n.language || 'en',
      })
      setCardBlob(blob)
      setCardPreviewUrl(URL.createObjectURL(blob))
    } catch {
      toast.error(t('compatibility.errorAnalyze'))
      setCardModalOpen(false)
    } finally {
      setIsGeneratingCard(false)
    }
  }

  const handleDownloadCard = () => {
    if (!cardBlob || !result) return
    const url = URL.createObjectURL(cardBlob)
    const link = document.createElement('a')
    link.href = url
    link.download = `soultype-${result.typeA}-${result.typeB}.png`
    document.body.appendChild(link)
    link.click()
    document.body.removeChild(link)
    URL.revokeObjectURL(url)
    toast.success(t('compatibility.downloaded'))
  }

  const handleNativeShareCard = async () => {
    if (!cardBlob || !result) return
    const file = new File(
      [cardBlob],
      `soultype-${result.typeA}-${result.typeB}.png`,
      { type: 'image/png' },
    )
    const shareUrl = buildShareUrl()
    const shareText = isFr
      ? `${result.typeA} × ${result.typeB} : ${result.score}% d'affinité cognitive (${result.headline}) sur SoulType !`
      : `${result.typeA} × ${result.typeB}: ${result.score}% cognitive affinity (${result.headline}) on SoulType!`

    if (
      typeof navigator !== 'undefined' &&
      'share' in navigator &&
      (!('canShare' in navigator) || navigator.canShare({ files: [file] }))
    ) {
      try {
        await navigator.share({
          title: 'SoulType Compatibility',
          text: shareText,
          url: shareUrl,
          files: [file],
        })
        toast.success(t('compatibility.shared'))
        return
      } catch (err) {
        if ((err as Error)?.name === 'AbortError') return
      }
    }
    handleDownloadCard()
  }

  const infoA = getArchetypeInfo(typeA)
  const infoB = getArchetypeInfo(typeB)
  const scoreRingRadius = 64
  const scoreRingCircumference = 2 * Math.PI * scoreRingRadius
  const scoreOffset = result
    ? scoreRingCircumference * (1 - Math.max(0, Math.min(100, result.score)) / 100)
    : scoreRingCircumference

  return (
    <div className="min-h-dvh bg-[#001809] text-[#c9ebd0] font-sans relative overflow-x-clip flex flex-col">
      <div className="pointer-events-none fixed inset-0 overflow-hidden z-0">
        <div className="absolute -top-24 -left-24 h-96 w-96 rounded-full bg-[#e9c349]/10 blur-[120px]" />
        <div className="absolute top-1/3 -right-24 h-96 w-96 rounded-full bg-[#c5c0fe]/10 blur-[120px]" />
      </div>

      {isLoggedIn ? (
        <header
          style={{
            paddingTop:
              'max(1.75rem, calc(env(safe-area-inset-top, 0px) + 1.25rem))',
          }}
          className="sticky top-0 z-40 flex items-center justify-between border-b border-white/5 bg-[#001809] px-4 sm:px-6 pb-4"
        >
          <div className="flex items-center gap-3">
            <Link
              to="/profile"
              className="flex h-9 w-9 items-center justify-center rounded-full border border-white/10 bg-white/5 text-[#c9ebd0] transition-colors hover:bg-white/10 hover:text-[#e9c349]"
            >
              <ArrowLeft className="h-4 w-4" />
            </Link>
            <span className="font-serif text-lg text-[#e9c349]">
              {t('compatibility.navLabel')}
            </span>
          </div>
          <Link
            to="/dashboard"
            className="text-xs font-semibold text-[#c8c5d0]/70 hover:text-[#e9c349] transition-colors"
          >
            SoulType
          </Link>
        </header>
      ) : (
        <Navbar />
      )}

      <main
        className={`relative z-10 mx-auto w-full max-w-5xl flex-1 px-4 sm:px-6 ${
          isLoggedIn ? 'pt-8 pb-28' : 'pt-28 sm:pt-32 pb-20'
        }`}
      >
        <div className="text-center max-w-2xl mx-auto">
          <div className="inline-flex items-center gap-2 rounded-full border border-[#e9c349]/30 bg-[#e9c349]/10 px-4 py-1.5 text-xs font-semibold uppercase tracking-widest text-[#e9c349]">
            <Sparkles className="h-3.5 w-3.5" />
            <span>{t('compatibility.badge')}</span>
          </div>
          <h1 className="mt-5 font-serif text-3xl sm:text-5xl font-normal tracking-tight text-white">
            {t('compatibility.title')}
          </h1>
          <p className="mt-3 text-sm sm:text-base text-[#c8c5d0]/75 leading-relaxed">
            {t('compatibility.subtitle')}
          </p>
        </div>

        <div className="mt-8 flex flex-wrap items-center justify-center gap-2.5">
          {(
            [
              {
                id: 'romantic',
                label: t('compatibility.modeRomantic'),
                icon: Heart,
              },
              {
                id: 'friendship',
                label: t('compatibility.modeFriendship'),
                icon: Users,
              },
              {
                id: 'work',
                label: t('compatibility.modeWork'),
                icon: Briefcase,
              },
            ] as const
          ).map(({ id, label, icon: Icon }) => {
            const active = relationType === id
            return (
              <button
                key={id}
                type="button"
                onClick={() => setRelationType(id)}
                className={`inline-flex items-center gap-2 rounded-full px-5 py-2.5 text-xs sm:text-sm font-semibold transition-all active:scale-95 ${
                  active
                    ? 'bg-[#e9c349] text-[#001809] shadow-[0_0_20px_rgba(233,195,73,0.28)]'
                    : 'border border-white/10 bg-white/[0.03] text-[#c8c5d0] hover:border-[#e9c349]/40 hover:text-white'
                }`}
              >
                <Icon className="h-4 w-4" />
                <span>{label}</span>
              </button>
            )
          })}
        </div>

        <div className="mt-8 grid grid-cols-1 gap-5 lg:grid-cols-2">
          <div className="rounded-[2rem] border border-[#e9c349]/20 bg-white/[0.025] p-5 sm:p-6 backdrop-blur-xl">
            <div className="flex items-center justify-between gap-3">
              <div>
                <p className="text-[11px] font-bold uppercase tracking-widest text-[#e9c349]/80">
                  {t('compatibility.personA')}
                </p>
                <div className="mt-1 flex items-baseline gap-2.5">
                  <span className="font-serif text-3xl text-[#e9c349]">
                    {typeA}
                  </span>
                  <span className="text-xs text-[#c9ebd0]/75">
                    {isFr ? infoA.titleFr : infoA.titleEn}
                  </span>
                </div>
              </div>
              <input
                type="text"
                maxLength={20}
                value={nameA}
                onChange={(e) => setNameA(e.target.value)}
                placeholder={t('compatibility.namePlaceholderA')}
                className="w-36 sm:w-44 rounded-full border border-white/10 bg-[#001809]/70 px-3.5 py-2 text-xs text-[#c9ebd0] placeholder:text-[#c8c5d0]/35 focus:border-[#e9c349]/50 focus:outline-none"
              />
            </div>

            <div className="mt-5 grid grid-cols-4 gap-2">
              {MBTI_TYPES.map((code) => {
                const selected = typeA === code
                return (
                  <button
                    key={code}
                    type="button"
                    onClick={() => setTypeA(code)}
                    className={`rounded-xl py-2.5 text-xs font-bold tracking-wider transition-all active:scale-95 ${
                      selected
                        ? 'bg-[#e9c349] text-[#001809] shadow-[0_0_14px_rgba(233,195,73,0.3)]'
                        : 'border border-white/8 bg-white/[0.02] text-[#c8c5d0]/80 hover:border-[#e9c349]/40 hover:text-white'
                    }`}
                  >
                    {code}
                  </button>
                )
              })}
            </div>
          </div>

          <div className="rounded-[2rem] border border-[#c5c0fe]/20 bg-white/[0.025] p-5 sm:p-6 backdrop-blur-xl">
            <div className="flex items-center justify-between gap-3">
              <div>
                <p className="text-[11px] font-bold uppercase tracking-widest text-[#c5c0fe]/85">
                  {t('compatibility.personB')}
                </p>
                <div className="mt-1 flex items-baseline gap-2.5">
                  <span className="font-serif text-3xl text-[#c5c0fe]">
                    {typeB}
                  </span>
                  <span className="text-xs text-[#c9ebd0]/75">
                    {isFr ? infoB.titleFr : infoB.titleEn}
                  </span>
                </div>
              </div>
              <input
                type="text"
                maxLength={20}
                value={nameB}
                onChange={(e) => setNameB(e.target.value)}
                placeholder={t('compatibility.namePlaceholderB')}
                className="w-36 sm:w-44 rounded-full border border-white/10 bg-[#001809]/70 px-3.5 py-2 text-xs text-[#c9ebd0] placeholder:text-[#c8c5d0]/35 focus:border-[#c5c0fe]/50 focus:outline-none"
              />
            </div>

            <div className="mt-5 grid grid-cols-4 gap-2">
              {MBTI_TYPES.map((code) => {
                const selected = typeB === code
                return (
                  <button
                    key={code}
                    type="button"
                    onClick={() => setTypeB(code)}
                    className={`rounded-xl py-2.5 text-xs font-bold tracking-wider transition-all active:scale-95 ${
                      selected
                        ? 'bg-[#c5c0fe] text-[#001809] shadow-[0_0_14px_rgba(197,192,254,0.3)]'
                        : 'border border-white/8 bg-white/[0.02] text-[#c8c5d0]/80 hover:border-[#c5c0fe]/40 hover:text-white'
                    }`}
                  >
                    {code}
                  </button>
                )
              })}
            </div>
          </div>
        </div>

        <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
          <button
            type="button"
            onClick={handleSwap}
            className="inline-flex items-center gap-2 rounded-full border border-white/10 bg-white/[0.03] px-4 py-2.5 text-xs font-semibold text-[#c8c5d0] transition-colors hover:border-white/25 hover:text-white active:scale-95"
          >
            <ArrowLeftRight className="h-3.5 w-3.5" />
            <span>{t('compatibility.swapBtn')}</span>
          </button>

          <Button
            type="button"
            disabled={isAnalyzing}
            onClick={() => void runAnalysis(typeA, typeB, relationType, true)}
            className="h-12 rounded-full bg-[#e9c349] px-8 text-sm font-bold text-[#001809] shadow-[0_0_25px_rgba(233,195,73,0.3)] transition-all hover:bg-[#e9c349]/90 active:scale-95 disabled:opacity-60"
          >
            {isAnalyzing ? (
              <span className="inline-flex items-center gap-2">
                <Loader2 className="h-4 w-4 animate-spin" />
                {t('compatibility.analyzing')}
              </span>
            ) : (
              <span className="inline-flex items-center gap-2">
                <Sparkles className="h-4 w-4" />
                {t('compatibility.analyzeBtn')}
              </span>
            )}
          </Button>

          <button
            type="button"
            onClick={handleRandom}
            className="inline-flex items-center gap-2 rounded-full border border-white/10 bg-white/[0.03] px-4 py-2.5 text-xs font-semibold text-[#c8c5d0] transition-colors hover:border-white/25 hover:text-white active:scale-95"
          >
            <Shuffle className="h-3.5 w-3.5" />
            <span>{t('compatibility.randomBtn')}</span>
          </button>
        </div>

        <div ref={resultSectionRef} className="scroll-mt-24">
          <AnimatePresence mode="wait">
            {result && (
              <motion.section
                key={`${result.typeA}-${result.typeB}-${result.relationType}`}
                initial={{ opacity: 0, y: 24 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -12 }}
                transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
                className="mt-12 space-y-6"
              >
                <div className="rounded-[2.25rem] border border-[#e9c349]/25 bg-gradient-to-b from-white/[0.045] to-white/[0.015] p-6 sm:p-10 text-center shadow-2xl backdrop-blur-xl">
                  <div className="flex items-center justify-center gap-4 text-xl sm:text-2xl font-serif">
                    <span className="text-[#e9c349]">
                      {nameA.trim() ? `${nameA.trim()} (${result.typeA})` : result.typeA}
                    </span>
                    <span className="text-white/40">×</span>
                    <span className="text-[#c5c0fe]">
                      {nameB.trim() ? `${nameB.trim()} (${result.typeB})` : result.typeB}
                    </span>
                  </div>

                  <div className="relative mx-auto mt-6 flex h-44 w-44 items-center justify-center">
                    <svg className="h-full w-full -rotate-90" viewBox="0 0 152 152">
                      <defs>
                        <linearGradient
                          id="compatScoreGrad"
                          x1="0%"
                          y1="0%"
                          x2="100%"
                          y2="100%"
                        >
                          <stop offset="0%" stopColor="#e9c349" />
                          <stop offset="100%" stopColor="#c5c0fe" />
                        </linearGradient>
                      </defs>
                      <circle
                        cx="76"
                        cy="76"
                        r={scoreRingRadius}
                        fill="none"
                        stroke="rgba(255,255,255,0.08)"
                        strokeWidth="10"
                      />
                      <motion.circle
                        cx="76"
                        cy="76"
                        r={scoreRingRadius}
                        fill="none"
                        stroke="url(#compatScoreGrad)"
                        strokeWidth="10"
                        strokeLinecap="round"
                        strokeDasharray={scoreRingCircumference}
                        initial={{ strokeDashoffset: scoreRingCircumference }}
                        animate={{ strokeDashoffset: scoreOffset }}
                        transition={{ duration: 1.1, ease: [0.22, 1, 0.36, 1] }}
                      />
                    </svg>
                    <div className="absolute inset-0 flex flex-col items-center justify-center">
                      <span className="font-serif text-4xl font-semibold text-white">
                        {result.score}%
                      </span>
                      <span className="mt-0.5 text-[10px] font-bold uppercase tracking-widest text-[#c9ebd0]/60">
                        {t('compatibility.scoreLabel')}
                      </span>
                    </div>
                  </div>

                  <h2 className="mt-5 font-serif text-2xl sm:text-3xl italic text-[#e9c349]">
                    “{result.headline}”
                  </h2>
                  <p className="mx-auto mt-4 max-w-2xl text-sm sm:text-base leading-relaxed text-[#c9ebd0]/90">
                    {result.summary}
                  </p>

                  <div className="mt-7 flex flex-wrap items-center justify-center gap-3">
                    <Button
                      type="button"
                      onClick={() => void handleOpenShareCard()}
                      className="h-11 rounded-full bg-[#e9c349] px-6 text-xs sm:text-sm font-bold text-[#001809] hover:bg-[#e9c349]/90 active:scale-95"
                    >
                      <Share2 className="mr-2 h-4 w-4" />
                      {t('compatibility.shareCardBtn')}
                    </Button>
                    <Button
                      type="button"
                      variant="outline"
                      onClick={() => void handleCopyLink()}
                      className="h-11 rounded-full border border-white/15 bg-white/[0.04] px-6 text-xs sm:text-sm font-semibold text-[#c9ebd0] hover:bg-white/[0.1] active:scale-95"
                    >
                      <Link2 className="mr-2 h-4 w-4" />
                      {t('compatibility.copyLinkBtn')}
                    </Button>
                  </div>
                </div>

                <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
                  <div className="rounded-[2rem] border border-[#c9ebd0]/15 bg-white/[0.025] p-6 backdrop-blur-xl">
                    <div className="flex items-center gap-2.5 text-[#e9c349]">
                      <Sparkles className="h-5 w-5" />
                      <h3 className="font-serif text-xl text-white">
                        {t('compatibility.synergiesTitle')}
                      </h3>
                    </div>
                    <ul className="mt-4 space-y-3">
                      {result.synergies.map((item, idx) => (
                        <li
                          key={idx}
                          className="flex items-start gap-3 text-sm leading-relaxed text-[#c9ebd0]/90"
                        >
                          <span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-[#e9c349]" />
                          <span>{item}</span>
                        </li>
                      ))}
                    </ul>
                  </div>

                  <div className="rounded-[2rem] border border-[#c5c0fe]/15 bg-white/[0.025] p-6 backdrop-blur-xl">
                    <div className="flex items-center gap-2.5 text-[#c5c0fe]">
                      <AlertCircle className="h-5 w-5" />
                      <h3 className="font-serif text-xl text-white">
                        {t('compatibility.frictionTitle')}
                      </h3>
                    </div>
                    <ul className="mt-4 space-y-3">
                      {result.frictionPoints.map((item, idx) => (
                        <li
                          key={idx}
                          className="flex items-start gap-3 text-sm leading-relaxed text-[#c8c5d0]/90"
                        >
                          <span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-[#c5c0fe]" />
                          <span>{item}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                </div>

                <div className="rounded-[2rem] border border-[#e9c349]/20 bg-[#e9c349]/[0.05] p-6 backdrop-blur-xl">
                  <div className="flex items-center gap-2.5 text-[#e9c349]">
                    <MessageCircle className="h-5 w-5" />
                    <h3 className="font-serif text-xl">
                      {t('compatibility.coachTitle')}
                    </h3>
                  </div>
                  <p className="mt-3 text-sm sm:text-base italic leading-relaxed text-[#c9ebd0]">
                    “{result.coachAdvice}”
                  </p>
                </div>

                <div className="rounded-[2rem] border border-white/10 bg-gradient-to-r from-[#042615] to-[#081c24] p-6 sm:p-8 flex flex-col sm:flex-row items-center justify-between gap-5">
                  <div className="text-center sm:text-left">
                    <h3 className="font-serif text-xl sm:text-2xl text-white">
                      {isLoggedIn
                        ? t('compatibility.ctaCoachTitle')
                        : t('compatibility.ctaGuestTitle')}
                    </h3>
                    <p className="mt-1.5 text-sm text-[#c8c5d0]/80">
                      {isLoggedIn
                        ? t('compatibility.ctaCoachDesc')
                        : t('compatibility.ctaGuestDesc')}
                    </p>
                  </div>
                  <Button
                    asChild
                    className="h-11 shrink-0 rounded-full bg-[#e9c349] px-6 text-sm font-bold text-[#001809] hover:bg-[#e9c349]/90 active:scale-95"
                  >
                    <Link to={isLoggedIn ? '/chat' : '/test'}>
                      <Compass className="mr-2 h-4 w-4" />
                      {isLoggedIn
                        ? t('compatibility.ctaCoachBtn')
                        : t('compatibility.ctaTestBtn')}
                    </Link>
                  </Button>
                </div>
              </motion.section>
            )}
          </AnimatePresence>
        </div>
      </main>

      {!isLoggedIn && <Footer />}

      <AnimatePresence>
        {cardModalOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setCardModalOpen(false)}
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4 backdrop-blur-md"
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.94, y: 12 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.94, y: 12 }}
              onClick={(e) => e.stopPropagation()}
              className="relative w-full max-w-md rounded-[2rem] border border-white/10 bg-[#001809] p-5 sm:p-6 shadow-2xl"
            >
              <button
                type="button"
                onClick={() => setCardModalOpen(false)}
                className="absolute right-4 top-4 flex h-9 w-9 items-center justify-center rounded-full border border-white/10 bg-white/5 text-[#c8c5d0] hover:text-white"
              >
                <X className="h-4 w-4" />
              </button>

              <h3 className="font-serif text-xl text-[#e9c349]">
                {t('compatibility.cardTitle')}
              </h3>
              <p className="mt-1 text-xs text-[#c8c5d0]/70">
                {t('compatibility.cardSubtitle')}
              </p>

              <div className="mt-4 overflow-hidden rounded-2xl border border-white/10 bg-[#001207] aspect-[4/5] flex items-center justify-center">
                {isGeneratingCard || !cardPreviewUrl ? (
                  <div className="flex flex-col items-center gap-3 text-xs text-[#c9ebd0]/70">
                    <Loader2 className="h-7 w-7 animate-spin text-[#e9c349]" />
                    <span>{t('compatibility.generatingCard')}</span>
                  </div>
                ) : (
                  <img
                    src={cardPreviewUrl}
                    alt="SoulType Compatibility Card"
                    className="h-full w-full object-contain"
                  />
                )}
              </div>

              <div className="mt-5 grid grid-cols-2 gap-2.5">
                <Button
                  type="button"
                  disabled={!cardBlob}
                  onClick={() => void handleNativeShareCard()}
                  className="h-11 rounded-full bg-[#e9c349] text-xs font-bold text-[#001809] hover:bg-[#e9c349]/90"
                >
                  <Share2 className="mr-1.5 h-4 w-4" />
                  {t('compatibility.shareNative')}
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  disabled={!cardBlob}
                  onClick={handleDownloadCard}
                  className="h-11 rounded-full border border-white/15 bg-white/[0.04] text-xs font-semibold text-[#c9ebd0] hover:bg-white/[0.1]"
                >
                  <Download className="mr-1.5 h-4 w-4" />
                  {t('compatibility.downloadPng')}
                </Button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}
