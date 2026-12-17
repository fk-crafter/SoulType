import { getArchetypeInfo } from '@/lib/archetypes'

export interface ShareCardScores {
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
}

export interface ShareCardOptions {
  type: string
  scores: ShareCardScores
  userName?: string
  language: string
}

function drawRoundedRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number,
) {
  ctx.beginPath()
  ctx.moveTo(x + r, y)
  ctx.lineTo(x + w - r, y)
  ctx.quadraticCurveTo(x + w, y, x + w, y + r)
  ctx.lineTo(x + w, y + h - r)
  ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h)
  ctx.lineTo(x + r, y + h)
  ctx.quadraticCurveTo(x, y + h, x, y + h - r)
  ctx.lineTo(x, y + r)
  ctx.quadraticCurveTo(x, y, x + r, y)
  ctx.closePath()
}

function wrapText(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number,
  maxLines: number,
): string[] {
  const words = text.split(/\s+/)
  const lines: string[] = []
  let current = ''

  for (const word of words) {
    const test = current ? `${current} ${word}` : word
    if (ctx.measureText(test).width <= maxWidth) {
      current = test
    } else {
      if (current) lines.push(current)
      current = word
      if (lines.length === maxLines - 1) break
    }
  }
  if (current && lines.length < maxLines) {
    lines.push(current)
  }
  return lines
}

export async function generateMbtiShareCard(
  options: ShareCardOptions,
): Promise<Blob> {
  const { type, scores, userName, language } = options
  const isFr = language.startsWith('fr')
  const archetype = getArchetypeInfo(type)
  const title = isFr ? archetype.titleFr : archetype.titleEn
  const strengths = (isFr ? archetype.strengthsFr : archetype.strengthsEn).slice(
    0,
    3,
  )
  const quote = isFr ? archetype.encouragementFr : archetype.encouragementEn

  if (typeof document !== 'undefined' && document.fonts) {
    await document.fonts.ready
  }

  const width = 1080
  const height = 1350
  const canvas = document.createElement('canvas')
  canvas.width = width
  canvas.height = height
  const ctx = canvas.getContext('2d')
  if (!ctx) {
    throw new Error('Impossible de générer la carte image.')
  }

  ctx.fillStyle = '#001809'
  ctx.fillRect(0, 0, width, height)

  const goldGlow = ctx.createRadialGradient(
    width / 2,
    180,
    40,
    width / 2,
    180,
    560,
  )
  goldGlow.addColorStop(0, 'rgba(233, 195, 73, 0.22)')
  goldGlow.addColorStop(1, 'rgba(0, 24, 9, 0)')
  ctx.fillStyle = goldGlow
  ctx.fillRect(0, 0, width, height)

  const violetGlow = ctx.createRadialGradient(
    width - 120,
    height - 200,
    30,
    width - 120,
    height - 200,
    500,
  )
  violetGlow.addColorStop(0, 'rgba(197, 192, 254, 0.14)')
  violetGlow.addColorStop(1, 'rgba(0, 24, 9, 0)')
  ctx.fillStyle = violetGlow
  ctx.fillRect(0, 0, width, height)

  drawRoundedRect(ctx, 48, 48, width - 96, height - 96, 48)
  ctx.fillStyle = 'rgba(255, 255, 255, 0.025)'
  ctx.fill()
  ctx.strokeStyle = 'rgba(233, 195, 73, 0.22)'
  ctx.lineWidth = 2
  ctx.stroke()

  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'

  const badgeText = userName
    ? `✦  SOULTYPE  •  ${userName.toUpperCase().slice(0, 20)}  ✦`
    : '✦  SOULTYPE ARCHETYPE  ✦'
  ctx.font = '700 22px Manrope, system-ui, sans-serif'
  const badgeWidth = Math.min(ctx.measureText(badgeText).width + 64, width - 180)
  drawRoundedRect(ctx, (width - badgeWidth) / 2, 108, badgeWidth, 54, 27)
  ctx.fillStyle = 'rgba(233, 195, 73, 0.12)'
  ctx.fill()
  ctx.strokeStyle = 'rgba(233, 195, 73, 0.35)'
  ctx.lineWidth = 1.5
  ctx.stroke()
  ctx.fillStyle = '#e9c349'
  ctx.fillText(badgeText, width / 2, 136)

  ctx.font = '500 132px Fraunces, Georgia, serif'
  ctx.fillStyle = '#e9c349'
  ctx.fillText(type, width / 2, 278)

  ctx.font = '500 46px Fraunces, Georgia, serif'
  ctx.fillStyle = '#c9ebd0'
  ctx.fillText(title, width / 2, 366)

  ctx.font = '600 22px Manrope, system-ui, sans-serif'
  const pillGap = 16
  const pillPadX = 28
  const pillHeights = 48
  const pillLabels = strengths.map((s) => `✦ ${s}`)
  const pillWidths = pillLabels.map(
    (label) => ctx.measureText(label).width + pillPadX * 2,
  )
  const totalPillsWidth =
    pillWidths.reduce((acc, w) => acc + w, 0) +
    pillGap * (pillLabels.length - 1)
  let pillX = (width - totalPillsWidth) / 2
  const pillY = 420

  pillLabels.forEach((label, idx) => {
    const pw = pillWidths[idx]
    drawRoundedRect(ctx, pillX, pillY, pw, pillHeights, 24)
    ctx.fillStyle = 'rgba(255, 255, 255, 0.06)'
    ctx.fill()
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.14)'
    ctx.lineWidth = 1.5
    ctx.stroke()
    ctx.fillStyle = '#c9ebd0'
    ctx.fillText(label, pillX + pw / 2, pillY + pillHeights / 2 + 1)
    pillX += pw + pillGap
  })

  const dimensions: Array<{
    leftLabel: string
    rightLabel: string
    leftVal: number
    rightVal: number
    color: string
  }> = [
    {
      leftLabel: isFr ? 'Extraversion (E)' : 'Extraverted (E)',
      rightLabel: isFr ? 'Introversion (I)' : 'Introverted (I)',
      leftVal: scores.E,
      rightVal: scores.I,
      color: '#e9c349',
    },
    {
      leftLabel: isFr ? 'Sensation (S)' : 'Sensing (S)',
      rightLabel: isFr ? 'Intuition (N)' : 'Intuition (N)',
      leftVal: scores.S,
      rightVal: scores.N,
      color: '#c5c0fe',
    },
    {
      leftLabel: isFr ? 'Pensée (T)' : 'Thinking (T)',
      rightLabel: isFr ? 'Sentiment (F)' : 'Feeling (F)',
      leftVal: scores.T,
      rightVal: scores.F,
      color: '#c9ebd0',
    },
    {
      leftLabel: isFr ? 'Jugement (J)' : 'Judging (J)',
      rightLabel: isFr ? 'Perception (P)' : 'Perceiving (P)',
      leftVal: scores.J,
      rightVal: scores.P,
      color: '#ffb4ab',
    },
  ]

  if (typeof scores.A === 'number' && typeof scores.Turbulent === 'number') {
    dimensions.push({
      leftLabel: isFr ? 'Assertif (A)' : 'Assertive (A)',
      rightLabel: isFr ? 'Turbulent (T)' : 'Turbulent (T)',
      leftVal: scores.A,
      rightVal: scores.Turbulent,
      color: '#7dd3fc',
    })
  }

  const cardX = 104
  const cardW = width - 208
  const cardY = 516
  const rowStep = dimensions.length === 5 ? 86 : 104
  const cardH = 44 + dimensions.length * rowStep

  drawRoundedRect(ctx, cardX, cardY, cardW, cardH, 36)
  ctx.fillStyle = 'rgba(197, 192, 254, 0.04)'
  ctx.fill()
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.08)'
  ctx.lineWidth = 1.5
  ctx.stroke()

  dimensions.forEach((dim, idx) => {
    const total = dim.leftVal + dim.rightVal || 100
    const leftPct = Math.round((dim.leftVal / total) * 100)
    const rightPct = 100 - leftPct
    const y = cardY + 52 + idx * rowStep
    const barX = cardX + 44
    const barW = cardW - 88
    const barY = y + 22
    const barH = 14

    ctx.font = '600 22px Manrope, system-ui, sans-serif'
    ctx.textAlign = 'left'
    ctx.fillStyle =
      leftPct >= rightPct ? '#ffffff' : 'rgba(200, 197, 208, 0.55)'
    ctx.fillText(`${dim.leftLabel}  ${leftPct}%`, barX, y)

    ctx.textAlign = 'right'
    ctx.fillStyle =
      rightPct > leftPct ? '#ffffff' : 'rgba(200, 197, 208, 0.55)'
    ctx.fillText(`${rightPct}%  ${dim.rightLabel}`, barX + barW, y)

    drawRoundedRect(ctx, barX, barY, barW, barH, 7)
    ctx.fillStyle = 'rgba(255, 255, 255, 0.08)'
    ctx.fill()

    const fillW = Math.max(18, (Math.max(leftPct, rightPct) / 100) * barW)
    const fillX = leftPct >= rightPct ? barX : barX + barW - fillW
    drawRoundedRect(ctx, fillX, barY, fillW, barH, 7)
    ctx.fillStyle = dim.color
    ctx.fill()
  })

  const quoteY = cardY + cardH + 56
  ctx.textAlign = 'center'
  ctx.font = 'italic 400 26px Fraunces, Georgia, serif'
  ctx.fillStyle = 'rgba(201, 235, 208, 0.88)'
  const quoteLines = wrapText(ctx, `« ${quote} »`, width - 240, 3)
  quoteLines.forEach((line, idx) => {
    ctx.fillText(line, width / 2, quoteY + idx * 38)
  })

  ctx.font = '500 22px Manrope, system-ui, sans-serif'
  ctx.fillStyle = 'rgba(200, 197, 208, 0.6)'
  ctx.fillText(
    isFr ? 'Découvre ton archétype sur' : 'Discover your archetype at',
    width / 2,
    height - 156,
  )

  ctx.font = '700 32px Manrope, system-ui, sans-serif'
  ctx.fillStyle = '#e9c349'
  ctx.fillText('www.soultype.app', width / 2, height - 112)

  return new Promise<Blob>((resolve, reject) => {
    canvas.toBlob(
      (blob) => {
        if (blob) resolve(blob)
        else reject(new Error('Échec de la génération PNG.'))
      },
      'image/png',
      1,
    )
  })
}
