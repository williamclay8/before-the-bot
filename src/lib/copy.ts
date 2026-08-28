import type { EvaluationResult, Round } from '../types'

export function formatResultCard(round: Round, result: EvaluationResult): string {
  const verdict =
    result.verdict === 'HUMAN_EDGE' ? 'HUMAN EDGE' : result.verdict === 'MACHINE_EDGE' ? 'MACHINE EDGE' : 'DRAW'
  return [
    'BEFORE THE BOT — ROUND',
    `Prompt: ${round.prompt}`,
    `Verdict: ${verdict}${result.estimated ? ' (estimated comparison)' : ''}`,
    `Agreement: ${result.agreementPercent}% conceptual overlap`,
    `Human ${result.humanScore}  |  Machine ${result.machineScore}  |  Speed ${result.speedScore}/20`,
    '',
    `Human (${round.confidence}%): ${round.humanAnswer}`,
    round.blindSpot ? `Blind spot: ${round.blindSpot}` : null,
    '',
    `Machine: ${round.aiAnswer}`,
    '',
    `YOU CAUGHT: ${result.humanCaught}`,
    `THE AI CAUGHT: ${result.aiCaught}`,
    `SHARED GROUND: ${result.sharedGround}`,
    `CONFIDENCE CHECK: ${result.confidenceCheck}`,
    `NEXT: ${result.betterNextQuestion}`,
  ]
    .filter((x) => x !== null)
    .join('\n')
}
