import type { EvaluatorComponents } from '../types'
import {
  hasHedging,
  hasStructure,
  normalize,
  overlapRatio,
  pickStrongestUnique,
  tokens,
  uniqueTokens,
  clamp,
  excerpt,
} from '../lib/text'
import { DEMO_PACKAGES } from './demoData'
import { genericAnswer } from './generic'

export function demoAnswerFor(prompt: string): { text: string; packaged: boolean } {
  const hit = DEMO_PACKAGES.find((p) => p.match(prompt))
  if (hit) return { text: hit.answer, packaged: true }
  return { text: genericAnswer(prompt), packaged: false }
}

export function localEvaluate(input: {
  prompt: string
  humanAnswer: string
  confidence: number
  blindSpot?: string
  aiAnswer: string
}): EvaluatorComponents {
  const human = input.humanAnswer.trim()
  const ai = input.aiAnswer.trim()
  const prompt = input.prompt.trim()
  const blind = (input.blindSpot || '').trim()
  const conf = clamp(input.confidence, 0, 100)

  const hTok = uniqueTokens(human)
  const aTok = uniqueTokens(ai)
  const pTok = uniqueTokens(prompt)
  const pkg = DEMO_PACKAGES.find((p) => p.match(prompt))
  const humanN = normalize(`${human} ${blind}`)
  const conceptHits = pkg ? pkg.concepts.filter((c) => humanN.includes(c)).length : 0
  const conceptScore = pkg ? conceptHits / Math.max(pkg.concepts.length, 1) : 0
  const coverage = overlapRatio(hTok, aTok)
  const reverse = overlapRatio(aTok, hTok)
  let agreement = Math.round(clamp(coverage * 72 + reverse * 18 + conceptScore * 22, 10, 94))
  if (human.length < 48) agreement = Math.min(agreement, 42)

  const hStruct = hasStructure(human)
  const aStruct = hasStructure(ai)
  const hRel = overlapRatio(hTok, new Set([...pTok, ...aTok]))
  const aRel = overlapRatio(aTok, pTok) * 0.4 + 0.6

  const hLen = human.length
  const brevity = hLen < 28 ? 0.35 : hLen < 60 ? 0.65 : hLen < 120 ? 0.85 : 1
  const noLengthBonus = hLen > 400 ? 0.92 : 1

  const humanReasoning = clamp(
    Math.round((12 + hRel * 14 + Math.min(hStruct, 6) * 2.2 + brevity * 8) * noLengthBonus),
    6,
    40,
  )
  const machineReasoning = clamp(Math.round(28 + aRel * 18 + Math.min(aStruct, 8) * 2.1), 18, 60)

  const uniqueHTerms = [...hTok].filter((t) => !aTok.has(t))
  const uniqueA = [...aTok].filter((t) => !hTok.has(t)).length
  const uniqueH = uniqueHTerms.length
  const humanUnique = clamp(
    Math.round(Math.min(20, uniqueH * 1.4 + (hStruct >= 3 ? 3 : 0) - (coverage > 0.7 ? 4 : 0))),
    0,
    20,
  )
  const machineUnique = clamp(Math.round(Math.min(25, 6 + uniqueA * 0.35 + (1 - coverage) * 6)), 0, 25)

  const namedUnknown = blind.length >= 8
  const hedge = hasHedging(human) || namedUnknown
  const completeness = humanReasoning / 40
  let cal = 8
  if (namedUnknown) cal += 6
  if (hedge) cal += 3
  if (conf >= 90 && !namedUnknown && hLen < 80) cal -= 8
  if (conf >= 75 && namedUnknown) cal += 2
  if (conf <= 24 && completeness > 0.7) cal -= 2
  if (conf >= 50 && conf <= 80 && namedUnknown) cal += 2
  const calibration = clamp(cal, 0, 20)

  const missingConcepts = pkg ? pkg.concepts.filter((c) => !humanN.includes(c)).slice(0, 4) : []
  const uniqueSnippet = pickStrongestUnique(human, ai)
  const humanCaught = describeHumanCaught({
    human,
    uniqueSnippet,
    uniqueHTerms,
    namedUnknown,
    blind,
    coverage,
  })
  const aiCaught = describeAiCaught({ ai, human, missingConcepts })
  const shared = sharedFromOverlap(human, ai, prompt, agreement)

  const label =
    conf <= 24 ? 'guessing' : conf <= 49 ? 'leaning' : conf <= 74 ? 'confident' : conf <= 89 ? 'very confident' : 'certain'

  let confidenceCheck: string
  if (conf >= 90 && !namedUnknown) {
    confidenceCheck = `You marked yourself ${label} without naming what would make the call wrong — the score treats that as under-qualified certainty.`
  } else if (conf >= 75 && namedUnknown) {
    confidenceCheck = `You were ${label} and still named a falsifier (${excerpt(blind, 120)}). That is coherent, as long as the unknown sits on the critical path.`
  } else if (conf < 40 && humanReasoning >= 28) {
    confidenceCheck = `The write-up is more complete than a ${label} stance implies. You may be holding a decision you already have.`
  } else if (!namedUnknown) {
    confidenceCheck = `A ${label} stance with no stated blind spot leaves calibration thin — the missing piece is what evidence would reverse you.`
  } else {
    confidenceCheck = `Confidence (${conf}%) tracks a named unknown. Keep the unknown attached to a measurement, not a mood.`
  }

  const better = pkg?.nextQuestion || betterQuestion(prompt, human, blind)

  return {
    agreementPercent: agreement,
    human: {
      reasoningQuality: humanReasoning,
      uniqueInsight: humanUnique,
      calibration,
    },
    machine: {
      reasoningQuality: machineReasoning,
      uniqueInsight: machineUnique,
      qualification: clamp(8 + (hasHedging(ai) ? 5 : 2) + Math.min(aStruct, 4), 0, 15),
    },
    humanCaught,
    aiCaught,
    sharedGround: shared,
    confidenceCheck,
    betterNextQuestion: better,
  }
}

function describeHumanCaught(input: {
  human: string
  uniqueSnippet: string | null
  uniqueHTerms: string[]
  namedUnknown: boolean
  blind: string
  coverage: number
}): string {
  if (input.uniqueSnippet && input.uniqueSnippet.length <= 180 && input.coverage < 0.78) {
    return input.uniqueSnippet
  }
  if (input.uniqueHTerms.length >= 2 && input.coverage < 0.7) {
    return `You brought ${input.uniqueHTerms.slice(0, 5).join(', ')} — a load the machine did not lead with.`
  }
  if (/otherwise|unless|if /.test(normalize(input.human))) {
    return `You compressed the call into a rule: ${excerpt(input.human, 180)}`
  }
  if (input.namedUnknown) {
    return excerpt(`You named a live unknown: ${input.blind}`, 220)
  }
  return excerpt(input.human, 180)
}

function describeAiCaught(input: { ai: string; human: string; missingConcepts: string[] }): string {
  if (input.missingConcepts.length >= 2) {
    return `The machine priced factors you did not name: ${input.missingConcepts.join(', ')}.`
  }
  const snip = pickStrongestUnique(input.ai, input.human)
  if (snip) return snip
  return 'The machine added constraints and qualifications around the same core question.'
}

function sharedFromOverlap(human: string, ai: string, prompt: string, agreement: number): string {
  const h = uniqueTokens(human)
  const a = uniqueTokens(ai)
  const shared = [...h].filter((t) => a.has(t)).slice(0, 6)
  if (/replace|repair/.test(normalize(prompt)) && /replace/.test(normalize(human)) && /repair/.test(normalize(human))) {
    return 'Both treat replace-versus-repair as a conditional cost decision, not a default upgrade.'
  }
  if (agreement < 40) {
    return 'Limited overlap — you and the machine are not yet solving the same frame of the question.'
  }
  if (shared.length >= 3) {
    return `Both orbit the same load-bearing ideas: ${shared.join(', ')}.`
  }
  return 'Both treat the prompt as a judgment under uncertainty rather than a single correct fact.'
}

function betterQuestion(prompt: string, human: string, blind: string): string {
  if (blind.length > 8) {
    return `What specific measurement would resolve this: “${excerpt(blind, 140)}”?`
  }
  const p = tokens(prompt).slice(0, 6).join(' ')
  if (/should/.test(normalize(prompt))) {
    return `What number, if it moved 20%, would flip the decision on ${excerpt(prompt, 80)}?`
  }
  return `What evidence in the next two weeks would falsify “${excerpt(human || p, 100)}”?`
}
