import { useEffect, useState } from 'react'
import { Download, Loader2, Share2, X } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import {
  generateMbtiShareCard,
  type ShareCardScores,
} from '@/lib/shareCard'

interface ShareMbtiCardButtonProps {
  type: string
  scores: ShareCardScores
  userName?: string
  className?: string
}

export function ShareMbtiCardButton({
  type,
  scores,
  userName,
  className,
}: ShareMbtiCardButtonProps) {
  const { t, i18n } = useTranslation()
  const [isOpen, setIsOpen] = useState(false)
  const [isGenerating, setIsGenerating] = useState(false)
  const [previewUrl, setPreviewUrl] = useState<string | null>(null)
  const [cardBlob, setCardBlob] = useState<Blob | null>(null)

  useEffect(() => {
    return () => {
      if (previewUrl) URL.revokeObjectURL(previewUrl)
    }
  }, [previewUrl])

  const handleOpen = async () => {
    setIsOpen(true)
    setIsGenerating(true)
    try {
      const blob = await generateMbtiShareCard({
        type,
        scores,
        userName,
        language: i18n.language,
      })
      if (previewUrl) URL.revokeObjectURL(previewUrl)
      setCardBlob(blob)
      setPreviewUrl(URL.createObjectURL(blob))
    } catch {
      toast.error(t('shareCard.error'))
      setIsOpen(false)
    } finally {
      setIsGenerating(false)
    }
  }

  const handleDownload = () => {
    if (!previewUrl) return
    const link = document.createElement('a')
    link.href = previewUrl
    link.download = `soultype-${type.toLowerCase()}.png`
    document.body.appendChild(link)
    link.click()
    link.remove()
    toast.success(t('shareCard.downloaded'))
  }

  const handleNativeShare = async () => {
    if (!cardBlob) return
    const file = new File([cardBlob], `soultype-${type.toLowerCase()}.png`, {
      type: 'image/png',
    })
    const shareText = t('shareCard.shareText', { type })

    if (
      typeof navigator !== 'undefined' &&
      typeof navigator.share === 'function'
    ) {
      try {
        if (navigator.canShare && navigator.canShare({ files: [file] })) {
          await navigator.share({
            title: `SoulType — ${type}`,
            text: shareText,
            files: [file],
          })
          return
        }
        await navigator.share({
          title: `SoulType — ${type}`,
          text: shareText,
          url: 'https://www.soultype.app',
        })
        return
      } catch (err) {
        if (err instanceof DOMException && err.name === 'AbortError') return
      }
    }

    handleDownload()
  }

  return (
    <>
      <Button
        type="button"
        variant="outline"
        onClick={handleOpen}
        className={
          className ||
          'flex h-12 w-full cursor-pointer items-center justify-center gap-2 rounded-full border border-[#e9c349]/35 bg-[#e9c349]/10 px-6 text-sm font-semibold text-[#e9c349] transition-colors hover:bg-[#e9c349]/20'
        }
      >
        <Share2 className="h-4 w-4" />
        <span>{t('shareCard.button')}</span>
      </Button>

      {isOpen && (
        <div
          onClick={() => setIsOpen(false)}
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4 backdrop-blur-md"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="relative flex max-h-[92dvh] w-full max-w-md flex-col items-center gap-4 overflow-y-auto rounded-[2rem] border border-white/10 bg-[#001809] p-5 shadow-2xl"
          >
            <div className="flex w-full items-center justify-between">
              <h3 className="font-serif text-lg text-[#e9c349]">
                {t('shareCard.modalTitle')}
              </h3>
              <button
                type="button"
                onClick={() => setIsOpen(false)}
                className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-full border border-white/10 bg-white/5 text-[#c8c5d0] transition-colors hover:bg-white/10"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="flex aspect-[4/5] w-full items-center justify-center overflow-hidden rounded-2xl border border-white/10 bg-black/40">
              {isGenerating || !previewUrl ? (
                <Loader2 className="h-8 w-8 animate-spin text-[#e9c349]" />
              ) : (
                <img
                  src={previewUrl}
                  alt={`SoulType ${type}`}
                  className="h-full w-full object-contain"
                />
              )}
            </div>

            <div className="flex w-full gap-3">
              <Button
                type="button"
                variant="outline"
                disabled={!previewUrl}
                onClick={handleDownload}
                className="flex h-12 flex-1 cursor-pointer items-center justify-center gap-2 rounded-full border border-white/15 bg-white/5 text-sm font-semibold text-[#c9ebd0] hover:bg-white/10"
              >
                <Download className="h-4 w-4" />
                <span>{t('shareCard.download')}</span>
              </Button>
              <Button
                type="button"
                disabled={!cardBlob}
                onClick={handleNativeShare}
                className="flex h-12 flex-1 cursor-pointer items-center justify-center gap-2 rounded-full bg-[#e9c349] text-sm font-bold text-[#001809] hover:bg-[#f6d773]"
              >
                <Share2 className="h-4 w-4" />
                <span>{t('shareCard.share')}</span>
              </Button>
            </div>
          </div>
        </div>
      )}
    </>
  )
}
