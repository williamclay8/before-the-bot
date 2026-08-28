import type { EvaluatorComponents, GenerateResult, StatusEvent } from '../types'
import { flags } from '../lib/text'
import { demoAnswerFor } from './evaluateLocal'
import { localEvaluate } from './evaluateLocal'
import { LANDFILL_ANSWER } from './demoData'

export type GenerateProgress = (event: StatusEvent) => void

let liveProbe: Promise<boolean> | null = null

async function probeLive(signal?: AbortSignal): Promise<boolean> {
  if (liveProbe) return liveProbe
  liveProbe = (async () => {
    try {
      const r = await fetch('./api/health', { signal })
      if (!r.ok) return false
      const j = await r.json().catch(() => null)
      return Boolean(j && j.live)
    } catch {
      return false
    }
  })()
  try {
    return await liveProbe
  } finally {
    // allow retry next round if it failed fast
  }
}

function latencyMs(fast: boolean): number {
  if (fast) return 280 + Math.floor(Math.random() * 420)
  return 6000 + Math.floor(Math.random() * 8000)
}

function sleep(ms: number, signal: AbortSignal): Promise<void> {
  return new Promise((resolve, reject) => {
    if (signal.aborted) {
      reject(new DOMException('Aborted', 'AbortError'))
      return
    }
    const t = window.setTimeout(resolve, ms)
    const onAbort = () => {
      window.clearTimeout(t)
      reject(new DOMException('Aborted', 'AbortError'))
    }
    signal.addEventListener('abort', onAbort, { once: true })
  })
}

export async function generateAnswer(
  prompt: string,
  signal: AbortSignal,
  onStatus?: GenerateProgress,
): Promise<GenerateResult> {
  const { fast, failAi } = flags()
  onStatus?.({ label: 'Request received', atMs: 0 })

  const started = Date.now()
  const live = !failAi && (await probeLive(signal))

  if (live) {
    try {
      onStatus?.({ label: 'Agent working', atMs: Date.now() - started })
      const r = await fetch('./api/generate', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ prompt }),
        signal,
      })
      if (!r.ok || r.status === 204) throw new Error('live-unavailable')
      const data = await r.json()
      const text = String(data.text || '').trim()
      if (!text) throw new Error('empty')
      onStatus?.({ label: 'Answer ready', atMs: Date.now() - started })
      return { text, demo: false }
    } catch (err) {
      if ((err as Error).name === 'AbortError') throw err
      // fall through to demo
    }
  }

  const wait = latencyMs(fast)
  const workingAt = Math.min(900, Math.floor(wait * 0.18))
  await sleep(workingAt, signal)
  onStatus?.({ label: 'Agent working', atMs: Date.now() - started })

  if (failAi) {
    await sleep(Math.min(400, wait - workingAt), signal)
    const demo = demoAnswerFor(prompt)
    onStatus?.({ label: 'Answer ready', atMs: Date.now() - started })
    return {
      text: demo.text || LANDFILL_ANSWER,
      demo: true,
      notice: 'Live request failed — Demo Mode completed the round.',
    }
  }

  const remain = Math.max(120, wait - (Date.now() - started))
  await sleep(remain, signal)
  const demo = demoAnswerFor(prompt)
  onStatus?.({ label: 'Answer ready', atMs: Date.now() - started })
  return { text: demo.text, demo: true }
}

export async function evaluateRound(
  input: {
    prompt: string
    humanAnswer: string
    confidence: number
    blindSpot?: string
    aiAnswer: string
  },
  signal: AbortSignal,
): Promise<{ components: EvaluatorComponents; estimated: boolean; demo: boolean }> {
  const { failEval } = flags()
  const local = () => ({
    components: localEvaluate(input),
    estimated: true,
    demo: true,
  })

  if (failEval) return local()

  const live = await probeLive(signal)
  if (!live) return local()

  try {
    const r = await fetch('./api/evaluate', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify(input),
      signal,
    })
    if (!r.ok || r.status === 204) return local()
    const data = await r.json()
    const parsed = parseEvaluator(data.text || data)
    if (!parsed) return local()
    return { components: parsed, estimated: false, demo: false }
  } catch (err) {
    if ((err as Error).name === 'AbortError') throw err
    return local()
  }
}

function parseEvaluator(raw: unknown): EvaluatorComponents | null {
  try {
    const obj = typeof raw === 'string' ? JSON.parse(raw) : raw
    if (!obj || typeof obj !== 'object') return null
    const o = obj as EvaluatorComponents
    if (typeof o.agreementPercent !== 'number') return null
    if (!o.human || !o.machine) return null
    return o
  } catch {
    return null
  }
}

export function resetLiveProbe(): void {
  liveProbe = null
}
