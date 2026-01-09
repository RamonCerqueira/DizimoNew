import { NextResponse } from 'next/server'

type Prayer = {
  id: string
  title: string
  text: string
  verseText?: string
  verseRef?: string
}

function isoDateKey(date: Date) {
  const y = date.getFullYear()
  const m = String(date.getMonth() + 1).padStart(2, '0')
  const d = String(date.getDate()).padStart(2, '0')
  return `${y}-${m}-${d}`
}

async function fetchDailyVerse() {
  // API oficial da CNBB com leituras litúrgicas em português
  const res = await fetch('https://liturgia.up.railway.app/dia', {
    next: { revalidate: 60 * 60 * 6 },
  })
  if (!res.ok) throw new Error('Falha ao buscar verso')
  const data = await res.json()

  // Extrai a primeira leitura ou salmo como versículo do dia
  const verse =
    data?.leituras?.find((l: any) => l.tipo === 'Primeira Leitura') ||
    data?.leituras?.find((l: any) => l.tipo === 'Salmo')

  const text = typeof verse?.texto === 'string' ? verse.texto.trim() : undefined
  const reference =
    typeof verse?.referencia === 'string' ? verse.referencia.trim() : undefined

  if (!text || !reference) throw new Error('Verso inválido')
  return { text, reference }
}

function buildPrayer(args: {
  title: string
  verseText?: string
  verseRef?: string
  body: string
  dateKey: string
}) {
  const verseLine =
    args.verseText && args.verseRef ? `“${args.verseText}” (${args.verseRef})` : undefined

  const text = [verseLine, args.body].filter(Boolean).join('\n\n')
  return {
    id: `${args.dateKey}:${args.title.toLowerCase().replace(/\s+/g, '-')}`,
    title: args.title,
    text,
    verseText: args.verseText,
    verseRef: args.verseRef,
  } satisfies Prayer
}

export async function GET() {
  const now = new Date()
  const dateKey = isoDateKey(now)

  try {
    const verse = await fetchDailyVerse()

    const prayers: Prayer[] = [
      buildPrayer({
        title: 'Oração da Manhã',
        verseText: verse.text,
        verseRef: verse.reference,
        dateKey,
        body:
          'Senhor, ao iniciar este dia, entrego-Vos meus pensamentos, palavras e obras. Conduzi-me na paz e na caridade, para que eu sirva com alegria e fidelidade.',
      }),
      buildPrayer({
        title: 'Oração de Gratidão',
        verseText: verse.text,
        verseRef: verse.reference,
        dateKey,
        body:
          'Pai de misericórdia, obrigado por cada graça recebida. Dai-me um coração atento ao bem e disposto a repartir, para que minha vida seja louvor ao Vosso amor.',
      }),
      buildPrayer({
        title: 'Oração pela Comunidade',
        verseText: verse.text,
        verseRef: verse.reference,
        dateKey,
        body:
          'Jesus, abençoai nossa comunidade. Fazei-nos instrumentos de unidade, acolhida e justiça, para que nossos passos revelem esperança e cuidado com os que mais precisam.',
      }),
    ]

    return NextResponse.json({ date: dateKey, prayers })
  } catch {
    const prayers: Prayer[] = [
      buildPrayer({
        title: 'Oração da Manhã',
        dateKey,
        body:
          'Senhor, ao iniciar este dia, entrego-Vos meus pensamentos, palavras e obras. Conduzi-me na paz e na caridade, para que eu sirva com alegria e fidelidade.',
      }),
      buildPrayer({
        title: 'Ato de Contrição',
        dateKey,
        body:
          'Meu Deus, eu me arrependo de todo o coração de Vos ter ofendido. Proponho firmemente, com a ajuda da Vossa graça, não mais pecar e evitar as ocasiões de pecado.',
      }),
      buildPrayer({
        title: 'Oração pela Comunidade',
        dateKey,
        body:
          'Senhor Jesus, abençoai nossa comunidade. Fazei-nos instrumentos de unidade e misericórdia, para que, em tudo, sejamos sinais do Vosso amor.',
      }),
    ]

    return NextResponse.json({ date: dateKey, prayers })
  }
}
