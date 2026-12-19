import { createFileRoute } from '@tanstack/react-router'
import { useEffect } from 'react'
import { useTranslation } from 'react-i18next'
import { HomeContent } from '@/components/home/HomeContent'

export const Route = createFileRoute('/fr')({
  component: FrenchRoutePage,
  head: () => ({
    meta: [
      { title: 'SoulType — Test MBTI, Journal & Soul Coach IA' },
      {
        name: 'description',
        content:
          'Découvrez votre archétype MBTI, échangez avec votre Soul Coach IA personnalisé, tenez votre journal émotionnel et recevez votre synthèse hebdomadaire.',
      },
      { property: 'og:url', content: 'https://www.soultype.app/fr' },
      { property: 'og:locale', content: 'fr_FR' },
      {
        property: 'og:title',
        content: 'SoulType — Découvrez votre archétype. Maîtrisez votre esprit.',
      },
      {
        property: 'og:description',
        content:
          'Test de personnalité MBTI gratuit, Soul Coach IA personnalisé, journal quotidien et synthèses psychologiques hebdomadaires.',
      },
    ],
  }),
})

function FrenchRoutePage() {
  const { i18n } = useTranslation()

  if (i18n.language !== 'fr') {
    void i18n.changeLanguage('fr')
  }

  useEffect(() => {
    try {
      localStorage.setItem('soultype_user_lang', 'fr')
    } catch {}
  }, [])

  return <HomeContent usersHelped={1205} />
}
