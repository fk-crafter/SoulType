import { getArchetypeInfo } from '@/lib/archetypes'

export type CompatibilityRelation = 'romantic' | 'friendship' | 'work'

export interface CompatibilityCardOptions {
  typeA: string
  typeB: string
  nameA?: string
  nameB?: string
  relationType: CompatibilityRelation
  score: number
  headline: string
  synergies: string[]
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

export async function generateCompatibilityShareCard(
  options: CompatibilityCardOptions,
): Promise<Blob> {
  const {
    typeA,
    typeB,
    nameA,
    nameB,
    relationType,
    score,
    headline,
    synergies,
    language,
  } = options

  const isFr = language.toLowerCase().startsWith('fr')
  const infoA = getArchetypeInfo(typeA)
  const infoB = getArchetypeInfo(typeB)
  const titleA = isFr ? infoA.titleFr : infoA.titleEn
  const titleB = isFr ? infoB.titleFr : infoB.titleEn

  const relationLabel = isFr
    ? relationType === 'romantic'
      ? 'COMPATIBILITÉ AMOUREUSE'
      : relationType === 'friendship'
        ? 'COMPATIBILITÉ AMICALE'
        : 'SYNERGIE PROFESSIONNELLE'
    : relationType === 'romantic'
      ? 'ROMANTIC COMPATIBILITY'
      : relationType === 'friendship'
        ? 'FRIENDSHIP COMPATIBILITY'
        : 'WORKPLACE SYNERGY'

  if (typeof document !== 'undefined' && 'fonts' in document) {
    try {
      await document.fonts.ready
    } catch {}
  }

  const width = 1080
  const height = 1350
  const canvas = document.createElement('canvas')
  canvas.width = width
  canvas.height = height
  const ctx = canvas.getContext('2d')
  if (!ctx) {
    throw new Error('Impossible de générer la carte sur ce navigateur')
  }

  const bgGrad = ctx.createLinearGradient(0, 0, width, height)
  bgGrad.addColorStop(0, '#001809')
  bgGrad.addColorStop(0.5, '#042414')
  bgGrad.addColorStop(1, '#001107')
  ctx.fillStyle = bgGrad
  ctx.fillRect(0, 0, width, height)

  const leftGlow = ctx.createRadialGradient(260, 420, 20, 260, 420, 460)
  leftGlow.addColorStop(0, 'rgba(233, 195, 73, 0.22)')
  leftGlow.addColorStop(1, 'rgba(233, 195, 73, 0)')
  ctx.fillStyle = leftGlow
  ctx.fillRect(0, 0, width, height)

  const rightGlow = ctx.createRadialGradient(820, 420, 20, 820, 420, 460)
  rightGlow.addColorStop(0, 'rgba(197, 192, 254, 0.22)')
  rightGlow.addColorStop(1, 'rgba(197, 192, 254, 0)')
  ctx.fillStyle = rightGlow
  ctx.fillRect(0, 0, width, height)

  drawRoundedRect(ctx, 44, 44, width - 88, height - 88, 48)
  ctx.strokeStyle = 'rgba(233, 195, 73, 0.22)'
  ctx.lineWidth = 2
  ctx.stroke()

  ctx.textAlign = 'center'
  ctx.fillStyle = '#e9c349'
  ctx.font = '600 24px "Plus Jakarta Sans", system-ui, sans-serif'
  ctx.fillText('S O U L T Y P E', width / 2, 118)

  const pillW = 460
  const pillH = 48
  drawRoundedRect(ctx, (width - pillW) / 2, 146, pillW, pillH, 24)
  ctx.fillStyle = 'rgba(233, 195, 73, 0.1)'
  ctx.fill()
  ctx.strokeStyle = 'rgba(233, 195, 73, 0.35)'
  ctx.lineWidth = 1.5
  ctx.stroke()

  ctx.fillStyle = '#e9c349'
  ctx.font = '700 18px "Plus Jakarta Sans", system-ui, sans-serif'
  ctx.fillText(relationLabel, width / 2, 177)

  const cardY = 240
  const cardW = 400
  const cardH = 220

  drawRoundedRect(ctx, 96, cardY, cardW, cardH, 32)
  ctx.fillStyle = 'rgba(233, 195, 73, 0.06)'
  ctx.fill()
  ctx.strokeStyle = 'rgba(233, 195, 73, 0.28)'
  ctx.lineWidth = 2
  ctx.stroke()

  drawRoundedRect(ctx, width - 96 - cardW, cardY, cardW, cardH, 32)
  ctx.fillStyle = 'rgba(197, 192, 254, 0.06)'
  ctx.fill()
  ctx.strokeStyle = 'rgba(197, 192, 254, 0.28)'
  ctx.lineWidth = 2
  ctx.stroke()

  const leftCx = 96 + cardW / 2
  const rightCx = width - 96 - cardW / 2

  if (nameA?.trim()) {
    ctx.fillStyle = 'rgba(233, 195, 73, 0.85)'
    ctx.font = '600 22px "Plus Jakarta Sans", system-ui, sans-serif'
    ctx.fillText(nameA.trim().slice(0, 18), leftCx, cardY + 46)
  }

  ctx.fillStyle = '#e9c349'
  ctx.font = '700 84px Georgia, serif'
  ctx.fillText(typeA, leftCx, cardY + (nameA?.trim() ? 136 : 122))

  ctx.fillStyle = 'rgba(201, 235, 208, 0.8)'
  ctx.font = '500 22px "Plus Jakarta Sans", system-ui, sans-serif'
  ctx.fillText(titleA, leftCx, cardY + 186)

  if (nameB?.trim()) {
    ctx.fillStyle = 'rgba(197, 192, 254, 0.9)'
    ctx.font = '600 22px "Plus Jakarta Sans", system-ui, sans-serif'
    ctx.fillText(nameB.trim().slice(0, 18), rightCx, cardY + 46)
  }

  ctx.fillStyle = '#c5c0fe'
  ctx.font = '700 84px Georgia, serif'
  ctx.fillText(typeB, rightCx, cardY + (nameB?.trim() ? 136 : 122))

  ctx.fillStyle = 'rgba(201, 235, 208, 0.8)'
  ctx.font = '500 22px "Plus Jakarta Sans", system-ui, sans-serif'
  ctx.fillText(titleB, rightCx, cardY + 186)

  ctx.beginPath()
  ctx.arc(width / 2, cardY + cardH / 2, 34, 0, Math.PI * 2)
  ctx.fillStyle = '#042414'
  ctx.fill()
  ctx.strokeStyle = 'rgba(233, 195, 73, 0.5)'
  ctx.lineWidth = 2
  ctx.stroke()

  ctx.fillStyle = '#e9c349'
  ctx.font = '600 34px "Plus Jakarta Sans", system-ui, sans-serif'
  ctx.fillText('×', width / 2, cardY + cardH / 2 + 12)

  const ringCx = width / 2
  const ringCy = 665
  const ringR = 132

  ctx.beginPath()
  ctx.arc(ringCx, ringCy, ringR, 0, Math.PI * 2)
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.08)'
  ctx.lineWidth = 16
  ctx.stroke()

  const startAngle = -Math.PI / 2
  const endAngle = startAngle + (Math.PI * 2 * Math.max(0, Math.min(100, score))) / 100
  const ringGrad = ctx.createLinearGradient(
    ringCx - ringR,
    ringCy - ringR,
    ringCx + ringR,
    ringCy + ringR,
  )
  ringGrad.addColorStop(0, '#e9c349')
  ringGrad.addColorStop(1, '#c5c0fe')

  ctx.beginPath()
  ctx.arc(ringCx, ringCy, ringR, startAngle, endAngle)
  ctx.strokeStyle = ringGrad
  ctx.lineWidth = 16
  ctx.lineCap = 'round'
  ctx.stroke()

  ctx.fillStyle = '#ffffff'
  ctx.font = '700 82px Georgia, serif'
  ctx.fillText(`${score}%`, ringCx, ringCy + 26)

  ctx.fillStyle = 'rgba(201, 235, 208, 0.65)'
  ctx.font = '600 18px "Plus Jakarta Sans", system-ui, sans-serif'
  ctx.fillText(
    isFr ? 'AFFINITÉ COGNITIVE' : 'COGNITIVE AFFINITY',
    ringCx,
    ringCy + 64,
  )

  ctx.fillStyle = '#e9c349'
  ctx.font = 'italic 46px Georgia, serif'
  const headlineLines = wrapText(ctx, `“${headline}”`, 860, 2)
  headlineLines.forEach((line, idx) => {
    ctx.fillText(line, width / 2, 875 + idx * 54)
  })

  const topSynergies = synergies.slice(0, 2)
  let boxY = headlineLines.length > 1 ? 990 : 950

  for (const item of topSynergies) {
    drawRoundedRect(ctx, 110, boxY, width - 220, 98, 24)
    ctx.fillStyle = 'rgba(201, 235, 208, 0.05)'
    ctx.fill()
    ctx.strokeStyle = 'rgba(201, 235, 208, 0.12)'
    ctx.lineWidth = 1.5
    ctx.stroke()

    ctx.beginPath()
    ctx.arc(152, boxY + 49, 7, 0, Math.PI * 2)
    ctx.fillStyle = '#e9c349'
    ctx.fill()

    ctx.textAlign = 'left'
    ctx.fillStyle = '#c9ebd0'
    ctx.font = '500 24px "Plus Jakarta Sans", system-ui, sans-serif'
    const lines = wrapText(ctx, item, width - 320, 2)
    const startTextY = lines.length === 1 ? boxY + 58 : boxY + 42
    lines.forEach((line, idx) => {
      ctx.fillText(line, 180, startTextY + idx * 32)
    })

    boxY += 116
  }

  ctx.textAlign = 'center'
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.08)'
  ctx.lineWidth = 1
  ctx.beginPath()
  ctx.moveTo(140, height - 150)
  ctx.lineTo(width - 140, height - 150)
  ctx.stroke()

  ctx.fillStyle = 'rgba(201, 235, 208, 0.7)'
  ctx.font = '500 22px "Plus Jakarta Sans", system-ui, sans-serif'
  ctx.fillText(
    isFr
      ? 'Teste ta compatibilité gratuitement sur'
      : 'Test your compatibility for free at',
    width / 2,
    height - 104,
  )

  ctx.fillStyle = '#e9c349'
  ctx.font = '700 26px "Plus Jakarta Sans", system-ui, sans-serif'
  ctx.fillText('soultype.app/compatibility', width / 2, height - 66)

  return new Promise<Blob>((resolve, reject) => {
    canvas.toBlob(
      (blob) => {
        if (blob) resolve(blob)
        else reject(new Error('Échec de la création de la carte PNG'))
      },
      'image/png',
      0.95,
    )
  })
}
