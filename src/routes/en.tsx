import { createFileRoute } from '@tanstack/react-router'
import { useEffect } from 'react'
import { useTranslation } from 'react-i18next'
import { HomeContent } from '@/components/home/HomeContent'

export const Route = createFileRoute('/en')({
  component: EnglishRoutePage,
  head: () => ({
    meta: [
      { title: 'SoulType — AI Personality Test, Daily Journal & Soul Coach' },
      {
        name: 'description',
        content:
          'Discover your MBTI archetype, talk with your personalized AI Soul Coach, track your daily emotional journal, and unlock weekly psychological syntheses.',
      },
      { property: 'og:url', content: 'https://www.soultype.app/en' },
      { property: 'og:locale', content: 'en_US' },
      {
        property: 'og:title',
        content: 'SoulType — Discover Your Archetype. Master Your Mind.',
      },
      {
        property: 'og:description',
        content:
          'Free MBTI personality test, personalized AI Soul Coach, daily journal, and weekly psychological syntheses.',
      },
    ],
  }),
})

function EnglishRoutePage() {
  const { i18n } = useTranslation()

  if (i18n.language !== 'en') {
    void i18n.changeLanguage('en')
  }

  useEffect(() => {
    try {
      localStorage.setItem('soultype_user_lang', 'en')
    } catch {}
  }, [])

  return <HomeContent usersHelped={1205} />
}
