export type FeastTone = 'gold' | 'purple' | 'marian'

export type Feast = {
  date: Date
  title: string
  tone: FeastTone
}

export function addDays(date: Date, deltaDays: number) {
  const d = new Date(date)
  d.setDate(d.getDate() + deltaDays)
  return d
}

export function isoDateKey(date: Date) {
  const y = date.getFullYear()
  const m = String(date.getMonth() + 1).padStart(2, '0')
  const d = String(date.getDate()).padStart(2, '0')
  return `${y}-${m}-${d}`
}

export function startOfMonth(date: Date) {
  return new Date(date.getFullYear(), date.getMonth(), 1)
}

export function endOfMonth(date: Date) {
  return new Date(date.getFullYear(), date.getMonth() + 1, 0)
}

export function calculateEaster(year: number) {
  const a = year % 19
  const b = Math.floor(year / 100)
  const c = year % 100
  const d = Math.floor(b / 4)
  const e = b % 4
  const f = Math.floor((b + 8) / 25)
  const g = Math.floor((b - f + 1) / 3)
  const h = (19 * a + b - d - g + 15) % 30
  const i = Math.floor(c / 4)
  const k = c % 4
  const l = (32 + 2 * e + 2 * i - h - k) % 7
  const m = Math.floor((a + 11 * h + 22 * l) / 451)
  const month = Math.floor((h + l - 7 * m + 114) / 31)
  const day = ((h + l - 7 * m + 114) % 31) + 1
  return new Date(year, month - 1, day)
}

export function getFeastsForYear(year: number): Feast[] {
  const fixed: Feast[] = [
    { date: new Date(year, 0, 1), title: 'Santa Maria, Mãe de Deus', tone: 'marian' },
    { date: new Date(year, 0, 6), title: 'Epifania do Senhor', tone: 'gold' },
    { date: new Date(year, 2, 19), title: 'São José', tone: 'gold' },
    { date: new Date(year, 2, 25), title: 'Anunciação do Senhor', tone: 'gold' },
    { date: new Date(year, 4, 13), title: 'Nossa Senhora de Fátima', tone: 'marian' },
    { date: new Date(year, 5, 29), title: 'São Pedro e São Paulo', tone: 'gold' },
    { date: new Date(year, 7, 15), title: 'Assunção de Maria', tone: 'marian' },
    { date: new Date(year, 9, 12), title: 'Nossa Senhora Aparecida', tone: 'marian' },
    { date: new Date(year, 10, 2), title: 'Comemoração de Todos os Fiéis Defuntos', tone: 'purple' },
    { date: new Date(year, 11, 8), title: 'Imaculada Conceição', tone: 'marian' },
    { date: new Date(year, 11, 24), title: 'Vigília do Natal', tone: 'gold' },
    { date: new Date(year, 11, 25), title: 'Natal do Senhor', tone: 'gold' },
  ]

  const easter = calculateEaster(year)
  const movable: Feast[] = [
    { date: addDays(easter, -46), title: 'Quarta-feira de Cinzas', tone: 'purple' },
    { date: addDays(easter, -2), title: 'Sexta-feira da Paixão', tone: 'purple' },
    { date: easter, title: 'Páscoa do Senhor', tone: 'gold' },
    { date: addDays(easter, 49), title: 'Pentecostes', tone: 'gold' },
    { date: addDays(easter, 60), title: 'Corpus Christi', tone: 'gold' },
  ]

  return [...fixed, ...movable].sort((a, b) => a.date.getTime() - b.date.getTime())
}

