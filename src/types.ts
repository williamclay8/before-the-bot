export type RoundStatus =
  | 'idle'
  | 'thinking'
  | 'human_locked'
  | 'ai_ready'
  | 'revealing'
  | 'evaluating'
  | 'complete'

export type Verdict = 'HUMAN_EDGE' | 'MACHINE_EDGE' | 'DRAW'

export type EvaluatorComponents = {
  agreementPercent: number
  human: {
    reasoningQuality: number
    uniqueInsight: number
    calibration: number
  }
  machine: {
    reasoningQuality: number
    uniqueInsight: number
    qualification: number
  }
  humanCaught: string
  aiCaught: string
  sharedGround: string
  confidenceCheck: string
  betterNextQuestion: string
}

export type EvaluationResult = EvaluatorComponents & {
  humanScore: number
  machineScore: number
  speedScore: number
  verdict: Verdict
  estimated: boolean
}

export type Round = {
  id: string
  prompt: string
  humanAnswer: string
  confidence: number
  blindSpot?: string
  aiAnswer: string
  startedAt: number
  aiCompletedAt: number
  humanLockedAt: number
  result: EvaluationResult
  demoMode: boolean
}

export type HistoryFile = {
  version: number
  rounds: Round[]
}

export type Mindprint = {
  roundsCompleted: number
  humanEdge: number
  draw: number
  machineEdge: number
  averageConfidence: number
  averageHumanScore: number
  earlyLockPercent: number
  pattern: string
  earlySignal: boolean
}

export type GenerateResult = {
  text: string
  demo: boolean
  notice?: string
}

export type StatusEvent = {
  label: string
  atMs: number
}

export const SUGGESTED_PROMPTS = [
  'Should a landfill replace an aging compactor now or repair it for two more years?',
  'What is the strongest reason this startup idea could fail?',
  'Should a first-time founder launch now or keep building for another month?',
] as const

export const STORAGE_KEY = 'before-the-bot.history'
export const STORAGE_VERSION = 1

export const ANSWER_SOFT = 280
export const ANSWER_HARD = 500
