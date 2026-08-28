import { describe, it } from 'node:test'
import assert from 'node:assert/strict'
import { finalizeEvaluation, speedScore } from './scoring.ts'
import { localEvaluate } from '../ai/evaluateLocal.ts'
import { LANDFILL_ANSWER, LANDFILL_PROMPT } from '../ai/demoData.ts'

describe('speedScore', () => {
  it('awards 20 when locked before AI', () => {
    assert.equal(speedScore(1000, 5000), 20)
  })
  it('awards 10 within 5s after AI', () => {
    assert.equal(speedScore(6000, 5000), 10)
  })
  it('awards 0 after 5s', () => {
    assert.equal(speedScore(11000, 5000), 0)
  })
})

describe('finalizeEvaluation', () => {
  it('clamps and computes verdict without evaluator totals', () => {
    const result = finalizeEvaluation(
      {
        agreementPercent: 140,
        human: { reasoningQuality: 99, uniqueInsight: 99, calibration: 99 },
        machine: { reasoningQuality: 99, uniqueInsight: 99, qualification: 99 },
        humanCaught: 'x',
        aiCaught: 'y',
        sharedGround: 'z',
        confidenceCheck: 'c',
        betterNextQuestion: 'q',
      },
      50,
      false,
    )
    assert.ok(result.humanScore <= 100)
    assert.ok(result.machineScore <= 100)
    assert.equal(result.humanScore, 100)
    assert.equal(result.machineScore, 100)
    assert.equal(result.verdict, 'DRAW')
    assert.equal(result.speedScore, 20)
  })

  it('human edge requires +5', () => {
    const r = finalizeEvaluation(
      {
        agreementPercent: 50,
        human: { reasoningQuality: 40, uniqueInsight: 20, calibration: 20 },
        machine: { reasoningQuality: 40, uniqueInsight: 10, qualification: 10 },
        humanCaught: 'human unique',
        aiCaught: 'ai unique',
        sharedGround: 'shared ground here',
        confidenceCheck: 'confidence sentence',
        betterNextQuestion: 'next question here',
      },
      20,
      false,
    )
    assert.equal(r.humanScore, 100)
    assert.equal(r.machineScore, 60)
    assert.equal(r.verdict, 'HUMAN_EDGE')
  })
})

describe('landfill local eval', () => {
  it('produces dynamic comparison for the acceptance answer', () => {
    const human =
      'Replace it if rising downtime and fuel burn cost more than financing a newer machine; otherwise repair it and set a firm replacement trigger.'
    const components = localEvaluate({
      prompt: LANDFILL_PROMPT,
      humanAnswer: human,
      confidence: 78,
      blindSpot: 'I do not know its hours, repair history, or current density.',
      aiAnswer: LANDFILL_ANSWER,
    })
    const result = finalizeEvaluation(components, 20, true)
    assert.ok(result.agreementPercent >= 35)
    assert.ok(result.humanScore >= 50 && result.humanScore <= 100)
    assert.ok(result.machineScore >= 50 && result.machineScore <= 100)
    assert.match(result.humanCaught.toLowerCase(), /replace|downtime|trigger|fuel|unknown|hours/)
    assert.ok(result.aiCaught.length > 12)
    assert.ok(result.betterNextQuestion.length > 12)
    assert.ok(result.confidenceCheck.toLowerCase().includes('very confident') || result.confidenceCheck.includes('78') || result.confidenceCheck.toLowerCase().includes('falsifier'))
  })

  it('does not always declare the same winner', () => {
    const weak = localEvaluate({
      prompt: LANDFILL_PROMPT,
      humanAnswer: 'Replace it.',
      confidence: 95,
      aiAnswer: LANDFILL_ANSWER,
    })
    const strong = localEvaluate({
      prompt: LANDFILL_PROMPT,
      humanAnswer:
        'Replace it if rising downtime and fuel burn cost more than financing a newer machine; otherwise repair it and set a firm replacement trigger.',
      confidence: 70,
      blindSpot: 'I do not know its hours, repair history, or current density.',
      aiAnswer: LANDFILL_ANSWER,
    })
    const a = finalizeEvaluation(weak, 0, true)
    const b = finalizeEvaluation(strong, 20, true)
    assert.ok(b.humanScore > a.humanScore)
  })
})
