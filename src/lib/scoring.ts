import type { EvaluatorComponents, EvaluationResult, Verdict } from '../types'
import { clamp } from './text'

export function speedScore(humanLockedAt: number, aiCompletedAt: number): number {
  if (humanLockedAt <= aiCompletedAt) return 20
  const lag = humanLockedAt - aiCompletedAt
  if (lag <= 5000) return 10
  return 0
}

export function clampComponents(raw: EvaluatorComponents): EvaluatorComponents {
  return {
    agreementPercent: clamp(Math.round(raw.agreementPercent), 0, 100),
    human: {
      reasoningQuality: clamp(Math.round(raw.human.reasoningQuality), 0, 40),
      uniqueInsight: clamp(Math.round(raw.human.uniqueInsight), 0, 20),
      calibration: clamp(Math.round(raw.human.calibration), 0, 20),
    },
    machine: {
      reasoningQuality: clamp(Math.round(raw.machine.reasoningQuality), 0, 60),
      uniqueInsight: clamp(Math.round(raw.machine.uniqueInsight), 0, 25),
      qualification: clamp(Math.round(raw.machine.qualification), 0, 15),
    },
    humanCaught: sanitizeClaim(raw.humanCaught, 'A consideration the machine did not foreground.'),
    aiCaught: sanitizeClaim(raw.aiCaught, 'A constraint the human did not price.'),
    sharedGround: sanitizeClaim(raw.sharedGround, 'Both treat this as a judgment under uncertainty, not a trivia fact.'),
    confidenceCheck: sanitizeClaim(raw.confidenceCheck, 'Confidence should track named unknowns, not just conviction.'),
    betterNextQuestion: sanitizeClaim(raw.betterNextQuestion, 'What measurement would most change this decision?'),
  }
}

function sanitizeClaim(s: string, fallback: string): string {
  const t = (s || '').replace(/\s+/g, ' ').trim()
  if (t.length < 8) return fallback
  return t.slice(0, 420)
}

export function finalizeEvaluation(
  raw: EvaluatorComponents,
  speed: number,
  estimated: boolean,
): EvaluationResult {
  const c = clampComponents(raw)
  const speedClamped = clamp(Math.round(speed), 0, 20)
  const humanScore = clamp(
    c.human.reasoningQuality + c.human.uniqueInsight + c.human.calibration + speedClamped,
    0,
    100,
  )
  const machineScore = clamp(
    c.machine.reasoningQuality + c.machine.uniqueInsight + c.machine.qualification,
    0,
    100,
  )
  let verdict: Verdict = 'DRAW'
  if (humanScore >= machineScore + 5) verdict = 'HUMAN_EDGE'
  else if (machineScore >= humanScore + 5) verdict = 'MACHINE_EDGE'
  return {
    ...c,
    humanScore,
    machineScore,
    speedScore: speedClamped,
    verdict,
    estimated,
  }
}
