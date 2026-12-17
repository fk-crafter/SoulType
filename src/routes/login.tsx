import { createFileRoute, Link, useNavigate } from '@tanstack/react-router'
import { useState, useEffect } from 'react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import {
  Loader2,
  Eye,
  EyeOff,
  ArrowRight,
  Lock,
  ShieldCheck,
  Fingerprint,
  MailCheck,
} from 'lucide-react'
import { authClient } from '@/lib/auth-client'
import { useUserStore } from '@/store/userStore'
import { authSchema } from '@/lib/validations'
import { toast } from 'sonner'
import { useTranslation } from 'react-i18next'

export const Route = createFileRoute('/login')({
  component: LoginPage,
})

function LoginPage() {
  const { t } = useTranslation()
  const navigate = useNavigate()
  const setUser = useUserStore((state) => state.setUser)
  const storedUser = useUserStore((state) => state.user)
  const hasHydrated = useUserStore((state) => state._hasHydrated)
  const { data, isPending } = authClient.useSession()

  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [isLoading, setIsLoading] = useState(false)
  const [error, setError] = useState('')

  const [isUnverified, setIsUnverified] = useState(false)
  const [isResending, setIsResending] = useState(false)
  const [isForgotPassword, setIsForgotPassword] = useState(false)
  const [resetEmailSent, setResetEmailSent] = useState(false)
  const [isSendingReset, setIsSendingReset] = useState(false)

  useEffect(() => {
    if (storedUser) {
      navigate({ to: '/dashboard', replace: true })
      return
    }
    if (hasHydrated && !isPending && data?.session) {
      navigate({ to: '/dashboard', replace: true })
    }
  }, [storedUser, hasHydrated, isPending, data, navigate])

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault()

    const validation = authSchema.safeParse({ email, password })
    if (!validation.success) {
      setError(validation.error.issues[0].message)
      return
    }

    setIsLoading(true)
    setError('')

    try {
      const { data: resData, error: signInError } =
        await authClient.signIn.email({
          email,
          password,
          rememberMe: true,
        })

      if (signInError) {
        if (
          signInError.message?.toLowerCase().includes('email not verified') ||
          signInError.code === 'EMAIL_NOT_VERIFIED'
        ) {
          setIsUnverified(true)
        } else {
          setError(signInError.message || 'Invalid email or password.')
        }
        setIsLoading(false)
        return
      }

      setUser(resData.user)
      window.location.href = '/dashboard'
    } catch (err) {
      setError(t('auth.unexpectedError'))
      setIsLoading(false)
    }
  }

  const handleGoogleSignIn = async () => {
    setIsLoading(true)
    setError('')
    try {
      const { error: socialError } = await authClient.signIn.social({
        provider: 'google',
        callbackURL: `${window.location.origin}/dashboard`,
      })
      if (socialError) {
        setError(socialError.message || t('auth.unexpectedError'))
        setIsLoading(false)
      }
    } catch {
      setError(t('auth.unexpectedError'))
      setIsLoading(false)
    }
  }

  const handleResendEmail = async () => {
    setIsResending(true)
    try {
      const { error: resendError } = await authClient.sendVerificationEmail({
        email: email,
        callbackURL: window.location.origin,
      })

      if (resendError) {
        toast.error(t('auth.resendFailed'))
      } else {
        toast.success(t('auth.resendSuccess'))
      }
    } catch (err) {
      toast.error(t('auth.unexpectedError'))
    } finally {
      setIsResending(false)
    }
  }

  const handleForgotPassword = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!email.trim()) return

    setIsSendingReset(true)
    setError('')

    try {
      const { error: resetError } = await authClient.requestPasswordReset({
        email: email.trim(),
        redirectTo: `${window.location.origin}/reset-password`,
      })

      if (resetError) {
        setError(resetError.message || t('auth.unexpectedError'))
      } else {
        setResetEmailSent(true)
      }
    } catch (err) {
      setError(t('auth.unexpectedError'))
    } finally {
      setIsSendingReset(false)
    }
  }

  if (storedUser || (hasHydrated && !isPending && data?.session)) {
    return (
      <div className="flex min-h-dvh w-full items-center justify-center bg-[#001809]">
        <Loader2 className="h-8 w-8 animate-spin text-[#e9c349]" />
      </div>
    )
  }

  return (
    <div className="relative flex min-h-dvh w-full flex-col items-center justify-center overflow-hidden bg-[#001809] px-6 pb-[max(env(safe-area-inset-bottom),1.5rem)] pt-[max(env(safe-area-inset-top),1.5rem)] font-sans text-[#c9ebd0]">
      <div className="pointer-events-none absolute left-1/2 top-1/2 -z-10 h-[150vw] w-[150vw] -translate-x-1/2 -translate-y-1/2 rounded-full bg-[#c5c0fe] opacity-[0.03] blur-[80px] sm:h-125 sm:w-125 sm:blur-[100px]" />

      <div className="z-10 flex w-full max-w-md flex-1 flex-col justify-center sm:flex-initial sm:rounded-[2rem] sm:border sm:border-white/5 sm:bg-[rgba(197,192,254,0.02)] sm:p-10 sm:shadow-2xl sm:backdrop-blur-xl">
        {isForgotPassword ? (
          resetEmailSent ? (
            <div className="flex flex-col items-center text-center animate-in fade-in zoom-in duration-300">
              <div className="mb-6 flex h-16 w-16 items-center justify-center rounded-2xl border border-[#e9c349]/20 bg-[#e9c349]/10 shadow-[0_0_20px_rgba(233,195,73,0.1)]">
                <MailCheck className="h-8 w-8 text-[#e9c349]" />
              </div>
              <h2 className="mb-3 font-serif text-3xl font-normal tracking-tight text-[#e9c349]">
                {t('auth.resetEmailSentTitle')}
              </h2>
              <p className="mb-8 text-sm leading-relaxed text-[#c8c5d0]/70">
                {t('auth.resetEmailSentDesc')}{' '}
                <span className="font-semibold text-[#c9ebd0]">{email}</span>.
              </p>
              <Button
                onClick={() => {
                  setIsForgotPassword(false)
                  setResetEmailSent(false)
                  setError('')
                }}
                className="flex h-12 w-full items-center justify-center rounded-full bg-[#e9c349] text-sm font-bold tracking-wider text-[#001809] shadow-[0_0_20px_rgba(233,195,73,0.2)] transition-transform hover:bg-[#e9c349]/90 active:scale-[0.98]"
              >
                {t('auth.goToLogin')}
              </Button>
            </div>
          ) : (
            <div className="flex flex-col animate-in fade-in zoom-in duration-300">
              <div className="mb-8 flex flex-col items-center text-center">
                <div className="mb-4 flex h-14 w-14 items-center justify-center rounded-2xl border border-[#e9c349]/20 bg-[#e9c349]/10 shadow-[0_0_20px_rgba(233,195,73,0.1)]">
                  <Lock className="h-7 w-7 text-[#e9c349]" strokeWidth={1.5} />
                </div>
                <h1 className="mb-2 font-serif text-3xl font-normal tracking-tight text-[#e9c349]">
                  {t('auth.forgotPasswordTitle')}
                </h1>
                <p className="text-sm font-medium text-[#c8c5d0]/70">
                  {t('auth.forgotPasswordSubtitle')}
                </p>
              </div>

              <form
                onSubmit={handleForgotPassword}
                className="flex flex-col gap-5"
              >
                <Input
                  type="email"
                  placeholder={t('auth.email')}
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  required
                  className="h-12 w-full rounded-full border border-white/10 bg-[rgba(197,192,254,0.05)] px-6 text-sm text-[#c9ebd0] placeholder:text-[#c8c5d0]/40 focus-visible:ring-1 focus-visible:ring-[#e9c349]/30"
                />

                {error && (
                  <p className="text-center text-xs font-medium text-[#ffb4ab]">
                    {error}
                  </p>
                )}

                <Button
                  type="submit"
                  disabled={isSendingReset}
                  className="mt-2 flex h-12 w-full items-center justify-center rounded-full bg-[#e9c349] text-sm font-bold tracking-wider text-[#001809] shadow-[0_0_20px_rgba(233,195,73,0.2)] transition-all hover:bg-[#e9c349]/90 active:scale-[0.98]"
                >
                  {isSendingReset ? (
                    <Loader2 className="h-5 w-5 animate-spin" />
                  ) : (
                    <>
                      {t('auth.sendResetLink')}{' '}
                      <ArrowRight className="ml-2 h-4 w-4" />
                    </>
                  )}
                </Button>
              </form>

              <button
                type="button"
                onClick={() => {
                  setIsForgotPassword(false)
                  setError('')
                }}
                className="mt-6 text-xs font-bold text-[#c8c5d0]/50 hover:text-[#e9c349] transition-colors uppercase tracking-wider"
              >
                ← {t('auth.backToLogin')}
              </button>
            </div>
          )
        ) : !isUnverified ? (
          <>
            <div className="mb-8 flex flex-col items-center text-center">
              <div className="mb-4 flex h-14 w-14 items-center justify-center rounded-2xl border border-[#e9c349]/20 bg-[#e9c349]/10 shadow-[0_0_20px_rgba(233,195,73,0.1)]">
                <Fingerprint
                  className="h-7 w-7 text-[#e9c349]"
                  strokeWidth={1.5}
                />
              </div>
              <h1 className="mb-2 font-serif text-3xl font-normal tracking-tight text-[#e9c349]">
                {t('auth.loginTitle')}
              </h1>
              <p className="text-sm font-medium text-[#c8c5d0]/70">
                {t('auth.loginSubtitle')}
              </p>
            </div>

            <form onSubmit={handleLogin} className="flex flex-col gap-5">
              <div className="space-y-4">
                <Input
                  type="email"
                  placeholder={t('auth.email')}
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  required
                  className="h-12 w-full rounded-full border border-white/10 bg-[rgba(197,192,254,0.05)] px-6 text-sm text-[#c9ebd0] placeholder:text-[#c8c5d0]/40 focus-visible:ring-1 focus-visible:ring-[#e9c349]/30"
                />

                <div className="relative">
                  <Input
                    type={showPassword ? 'text' : 'password'}
                    placeholder={t('auth.password')}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    required
                    className="h-12 w-full rounded-full border border-white/10 bg-[rgba(197,192,254,0.05)] pl-6 pr-12 text-sm text-[#c9ebd0] placeholder:text-[#c8c5d0]/40 focus-visible:ring-1 focus-visible:ring-[#e9c349]/30"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute right-4 top-1/2 -translate-y-1/2 text-[#c8c5d0]/40 transition-colors hover:text-[#e9c349]"
                  >
                    {showPassword ? (
                      <EyeOff className="h-4 w-4" />
                    ) : (
                      <Eye className="h-4 w-4" />
                    )}
                  </button>
                </div>

                <div className="flex justify-end px-2">
                  <button
                    type="button"
                    onClick={() => {
                      setIsForgotPassword(true)
                      setError('')
                    }}
                    className="text-xs font-medium text-[#c8c5d0]/60 transition-colors hover:text-[#e9c349]"
                  >
                    {t('auth.forgotPassword')}
                  </button>
                </div>
              </div>

              {error && (
                <p className="text-center text-xs font-medium text-[#ffb4ab]">
                  {error}
                </p>
              )}

              <Button
                type="submit"
                disabled={isLoading}
                className="mt-2 flex h-12 w-full items-center justify-center rounded-full bg-[#e9c349] text-sm font-bold tracking-wider text-[#001809] shadow-[0_0_20px_rgba(233,195,73,0.2)] transition-all hover:bg-[#e9c349]/90 active:scale-[0.98]"
              >
                {isLoading ? (
                  <Loader2 className="h-5 w-5 animate-spin" />
                ) : (
                  <>
                    {t('auth.enterSanctuary')}{' '}
                    <ArrowRight className="ml-2 h-4 w-4" />
                  </>
                )}
              </Button>

              <div className="relative my-4 flex items-center justify-center">
                <div className="absolute w-full border-t border-white/5"></div>
                <span className="relative bg-[#001809] px-4 text-[10px] font-bold tracking-[0.2em] text-[#c8c5d0]/40 uppercase sm:bg-transparent">
                  {t('auth.or')}
                </span>
              </div>

              <Button
                type="button"
                variant="outline"
                disabled={isLoading}
                onClick={handleGoogleSignIn}
                className="flex h-12 w-full cursor-pointer items-center justify-center gap-2 rounded-full border border-white/15 bg-white/[0.03] px-6 text-sm font-semibold text-[#c8c5d0] transition-colors hover:border-white/25 hover:bg-white/[0.07] hover:text-white disabled:opacity-50"
              >
                <svg
                  className="mr-1 h-4 w-4 shrink-0"
                  viewBox="0 0 24 24"
                >
                  <path
                    d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
                    fill="#ffffff"
                  />
                  <path
                    d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
                    fill="#ffffff"
                  />
                  <path
                    d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"
                    fill="#ffffff"
                  />
                  <path
                    d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"
                    fill="#ffffff"
                  />
                </svg>
                <span className="truncate">{t('auth.continueGoogle')}</span>
              </Button>
            </form>

            <div className="mt-8 text-center text-xs font-medium text-[#c8c5d0]/60">
              {t('auth.firstTime')}{' '}
              <Link
                to="/register"
                className="font-bold text-[#e9c349] transition-opacity hover:opacity-80"
              >
                {t('auth.beginJourney')}
              </Link>
            </div>
          </>
        ) : (
          <div className="flex flex-col items-center text-center animate-in fade-in zoom-in duration-300">
            <div className="mb-6 flex h-16 w-16 items-center justify-center rounded-2xl border border-[#e9c349]/20 bg-[#e9c349]/10 shadow-[0_0_20px_rgba(233,195,73,0.1)]">
              <MailCheck className="h-8 w-8 text-[#e9c349]" />
            </div>
            <h2 className="mb-3 font-serif text-3xl font-normal tracking-tight text-[#e9c349]">
              {t('auth.sanctuaryAwaits')}
            </h2>
            <p className="mb-8 text-sm leading-relaxed text-[#c8c5d0]/70">
              {t('auth.unverifiedDesc')}
            </p>
            <Button
              onClick={handleResendEmail}
              disabled={isResending}
              className="flex h-12 w-full items-center justify-center rounded-full bg-[#e9c349] text-sm font-bold tracking-wider text-[#001809] shadow-[0_0_20px_rgba(233,195,73,0.2)] transition-transform hover:bg-[#e9c349]/90 active:scale-[0.98]"
            >
              {isResending ? (
                <Loader2 className="h-5 w-5 animate-spin" />
              ) : (
                t('auth.resendVerification')
              )}
            </Button>
            <button
              onClick={() => setIsUnverified(false)}
              className="mt-6 text-xs font-bold text-[#c8c5d0]/50 hover:text-[#e9c349] transition-colors uppercase tracking-wider"
            >
              ← {t('auth.backToLogin')}
            </button>
          </div>
        )}
      </div>

      <div className="mt-auto flex shrink-0 items-center justify-center gap-6 pt-8 text-[10px] font-semibold text-[#c8c5d0]/30 sm:mt-8 sm:pt-0 sm:text-xs">
        <div className="flex items-center gap-1.5 uppercase tracking-wider">
          <Lock className="h-3 w-3" /> {t('auth.secureConnection')}
        </div>
        <div className="flex items-center gap-1.5 uppercase tracking-wider">
          <ShieldCheck className="h-3 w-3" /> {t('auth.privacyGuarded')}
        </div>
      </div>
    </div>
  )
}
