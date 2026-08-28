import { describe, it } from 'node:test'
import assert from 'node:assert/strict'
import { computeMindprint } from '../storage/history.ts'
import type { Round } from '../types.ts'

function round(partial: Partial<Round> & Pick<Round, 'id' | 'result'>): Round {
  return {
    prompt: 'p',
    humanAnswer: 'h',
    confidence: 70,
    aiAnswer: 'a',
    startedAt: 1,
    aiCompletedAt: 10,
    humanLockedAt: 8,
    demoMode: true,
    ...partial,
  }
}

describe('mindprint', () => {
  it('returns null with no rounds', () => {
    assert.equal(computeMindprint([]), null)
  })
  it('labels early signal before five rounds', () => {
    const r = round({
      id: '1',
      result: {
        agreementPercent: 50,
        human: { reasoningQuality: 20, uniqueInsight: 10, calibration: 10 },
        machine: { reasoningQuality: 40, uniqueInsight: 10, qualification: 10 },
        humanCaught: 'h',
        aiCaught: 'a',
        sharedGround: 's',
        confidenceCheck: 'c',
        betterNextQuestion: 'n',
        humanScore: 60,
        machineScore: 60,
        speedScore: 20,
        verdict: 'DRAW',
        estimated: true,
      },
    })
    const m = computeMindprint([r])
    assert.ok(m)
    assert.equal(m!.earlySignal, true)
    assert.match(m!.pattern, /EARLY SIGNAL/)
    assert.equal(m!.roundsCompleted, 1)
    assert.equal(m!.earlyLockPercent, 100)
  })
})
