import type { HistoryFile, Mindprint, Round } from '../types'
import { STORAGE_KEY, STORAGE_VERSION } from '../types'

export function loadHistory(): Round[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (!raw) return []
    const parsed = JSON.parse(raw) as HistoryFile | Round[]
    if (Array.isArray(parsed)) return sanitizeRounds(parsed)
    if (!parsed || parsed.version !== STORAGE_VERSION || !Array.isArray(parsed.rounds)) return []
    return sanitizeRounds(parsed.rounds)
  } catch {
    return []
  }
}

export function saveHistory(rounds: Round[]): void {
  const file: HistoryFile = { version: STORAGE_VERSION, rounds: rounds.slice(0, 80) }
  localStorage.setItem(STORAGE_KEY, JSON.stringify(file))
}

function sanitizeRounds(rows: unknown[]): Round[] {
  const out: Round[] = []
  for (const r of rows) {
    if (!r || typeof r !== 'object') continue
    const x = r as Round
    if (!x.id || !x.prompt || !x.result) continue
    if (typeof x.result.humanScore !== 'number') continue
    out.push(x)
  }
  return out
}

export function computeMindprint(rounds: Round[]): Mindprint | null {
  if (rounds.length === 0) return null
  const n = rounds.length
  let humanEdge = 0
  let draw = 0
  let machineEdge = 0
  let conf = 0
  let humanScore = 0
  let early = 0
  for (const r of rounds) {
    if (r.result.verdict === 'HUMAN_EDGE') humanEdge += 1
    else if (r.result.verdict === 'DRAW') draw += 1
    else machineEdge += 1
    conf += r.confidence
    humanScore += r.result.humanScore
    if (r.humanLockedAt <= r.aiCompletedAt) early += 1
  }
  const earlyLockPercent = Math.round((early / n) * 100)
  const averageConfidence = Math.round(conf / n)
  const averageHumanScore = Math.round(humanScore / n)
  const earlySignal = n < 5
  return {
    roundsCompleted: n,
    humanEdge,
    draw,
    machineEdge,
    averageConfidence,
    averageHumanScore,
    earlyLockPercent,
    earlySignal,
    pattern: patternStatement({
      n,
      earlyLockPercent,
      averageConfidence,
      humanEdge,
      machineEdge,
      averageHumanScore,
      earlySignal,
    }),
  }
}

function patternStatement(s: {
  n: number
  earlyLockPercent: number
  averageConfidence: number
  humanEdge: number
  machineEdge: number
  averageHumanScore: number
  earlySignal: boolean
}): string {
  const prefix = s.earlySignal ? 'EARLY SIGNAL. ' : ''
  if (s.n === 1) {
    return prefix + 'One round is a pulse, not a profile. Run it back before reading too much into it.'
  }
  if (s.earlyLockPercent >= 60 && s.averageConfidence >= 80) {
    return prefix + 'You decide quickly, but your blind spots improve when confidence stays below 80%.'
  }
  if (s.earlyLockPercent >= 60 && s.averageConfidence < 70) {
    return prefix + 'You lock early without overclaiming — the edge will come from naming the missing number, not from waiting.'
  }
  if (s.humanEdge > s.machineEdge) {
    return prefix + 'When you name a failure condition, you tend to take the edge.'
  }
  if (s.machineEdge > s.humanEdge + 1) {
    return prefix + 'The machine usually adds a constraint you did not price. Ask for the missing measurement first.'
  }
  if (s.averageHumanScore >= 78) {
    return prefix + 'Your write-ups are holding their own. Keep the trigger in the sentence, not in the footnote.'
  }
  return prefix + 'You are building a judgment habit. Keep committing before the reveal — the comparison is the teacher.'
}
