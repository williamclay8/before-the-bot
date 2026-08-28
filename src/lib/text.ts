const STOP = new Set([
  'the', 'a', 'an', 'and', 'or', 'to', 'of', 'in', 'on', 'for', 'it', 'is', 'be',
  'this', 'that', 'with', 'as', 'at', 'by', 'from', 'if', 'not', 'but', 'are',
  'was', 'were', 'will', 'can', 'could', 'should', 'would', 'than', 'then',
  'its', 'their', 'your', 'you', 'i', 'we', 'they', 'he', 'she', 'do', 'does',
  'did', 'have', 'has', 'had', 'more', 'less', 'very', 'just', 'into', 'about',
  'over', 'under', 'out', 'up', 'so', 'too', 'also', 'now', 'new', 'old',
])

export function clamp(n: number, min: number, max: number): number {
  if (!Number.isFinite(n)) return min
  return Math.min(max, Math.max(min, n))
}

export function normalize(text: string): string {
  return text
    .toLowerCase()
    .replace(/['’]/g, '')
    .replace(/[^a-z0-9]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
}

export function tokens(text: string): string[] {
  return normalize(text)
    .split(' ')
    .filter((t) => t.length > 2 && !STOP.has(t))
}

export function uniqueTokens(text: string): Set<string> {
  return new Set(tokens(text))
}

export function jaccard(a: Set<string>, b: Set<string>): number {
  if (a.size === 0 && b.size === 0) return 0
  let inter = 0
  for (const x of a) if (b.has(x)) inter += 1
  const union = a.size + b.size - inter
  return union === 0 ? 0 : inter / union
}

export function overlapRatio(source: Set<string>, other: Set<string>): number {
  if (source.size === 0) return 0
  let n = 0
  for (const x of source) if (other.has(x)) n += 1
  return n / source.size
}

export function sentences(text: string): string[] {
  return text
    .split(/(?<=[.!?])\s+|\n+/)
    .map((s) => s.trim())
    .filter((s) => s.length > 12)
}

export function excerpt(text: string, max = 420): string {
  const t = text.trim()
  if (t.length <= max) return t
  const cut = t.slice(0, max)
  const last = Math.max(cut.lastIndexOf('. '), cut.lastIndexOf(' '))
  return (last > 80 ? cut.slice(0, last) : cut).trim() + '…'
}

export function hasStructure(text: string): number {
  const t = normalize(text)
  const cues = [
    'because', 'unless', 'if ', 'if the', 'otherwise', 'tradeoff', 'risk',
    'cost', 'versus', ' vs ', 'trigger', 'only if', 'rather than', 'depends',
    'conditional', 'however', 'but ', 'while ', 'given', 'assume',
  ]
  let n = 0
  for (const c of cues) if (t.includes(c.trim())) n += 1
  return n
}

export function hasHedging(text: string): boolean {
  const t = normalize(text)
  return [
    'if ', 'unless', 'unknown', 'not know', 'dont know', 'do not know',
    'might', 'could', 'uncertain', 'depends', 'missing', 'without',
    'assume', 'risk', 'blind',
  ].some((w) => t.includes(w.trim()))
}

export function id(): string {
  return `r_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 8)}`
}

export function confidenceLabel(n: number): string {
  const c = clamp(n, 0, 100)
  if (c <= 24) return 'GUESSING'
  if (c <= 49) return 'LEANING'
  if (c <= 74) return 'CONFIDENT'
  if (c <= 89) return 'VERY CONFIDENT'
  return 'CERTAIN'
}

export function formatMs(ms: number): string {
  const s = Math.max(0, ms) / 1000
  const m = Math.floor(s / 60)
  const rem = s - m * 60
  if (m <= 0) return rem.toFixed(1).padStart(4, '0') + 's'
  return `${m}:${rem.toFixed(1).padStart(4, '0')}`
}

export function pickStrongestUnique(source: string, other: string): string | null {
  const otherTok = uniqueTokens(other)
  const ss = sentences(source)
  if (ss.length === 0) {
    const leftover = tokens(source).filter((t) => !otherTok.has(t)).slice(0, 8)
    return leftover.length ? leftover.join(' ') : null
  }
  let best = ''
  let bestScore = 0
  for (const s of ss) {
    const st = uniqueTokens(s)
    let unique = 0
    for (const t of st) if (!otherTok.has(t)) unique += 1
    const score = unique * 2 + Math.min(st.size, 8) * 0.15
    if (score > bestScore) {
      bestScore = score
      best = s
    }
  }
  if (bestScore < 1.2) return null
  return best.length > 220 ? excerpt(best, 220) : best
}

export function flags(): { fast: boolean; failAi: boolean; failEval: boolean } {
  if (typeof window === 'undefined') return { fast: false, failAi: false, failEval: false }
  const q = new URLSearchParams(window.location.search)
  return {
    fast: q.get('fast') === '1' || q.get('fast') === 'true',
    failAi: q.get('failAi') === '1',
    failEval: q.get('failEval') === '1',
  }
}
