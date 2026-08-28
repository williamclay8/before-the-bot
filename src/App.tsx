import { useCallback, useEffect, useRef, useState } from 'react'
import type { EvaluationResult, Round, RoundStatus } from './types'
import { generateAnswer, evaluateRound } from './ai/adapter'
import { finalizeEvaluation, speedScore } from './lib/scoring'
import { formatResultCard } from './lib/copy'
import { id } from './lib/text'
import { loadHistory, saveHistory } from './storage/history'
import { Welcome } from './components/Welcome'
import { ThinkingRace } from './components/ThinkingRace'
import { Reveal } from './components/Reveal'
import { Results } from './components/Results'

type Live = {
  roundId: string
  prompt: string
  status: RoundStatus
  startedAt: number
  humanAnswer: string
  confidence: number
  blindSpot: string
  humanLockedAt: number | null
  aiAnswer: string
  aiCompletedAt: number | null
  statusLabel: string
  demoMode: boolean
  notice: string | null
  result: EvaluationResult | null
  showHuman: boolean
  showMachine: boolean
}

const idle = (): Live => ({
  roundId: '',
  prompt: '',
  status: 'idle',
  startedAt: 0,
  humanAnswer: '',
  confidence: 60,
  blindSpot: '',
  humanLockedAt: null,
  aiAnswer: '',
  aiCompletedAt: null,
  statusLabel: '',
  demoMode: true,
  notice: null,
  result: null,
  showHuman: false,
  showMachine: false,
})

export default function App() {
  const [draft, setDraft] = useState('')
  const [live, setLive] = useState<Live>(idle)
  const [history, setHistory] = useState<Round[]>(() => loadHistory())
  const [copied, setCopied] = useState(false)
  const abortRef = useRef<AbortController | null>(null)
  const evalOnce = useRef<string | null>(null)

  useEffect(() => {
    return () => abortRef.current?.abort()
  }, [])

  const persist = useCallback((rows: Round[]) => {
    setHistory(rows)
    saveHistory(rows)
  }, [])

  const startRound = useCallback((prompt: string) => {
    abortRef.current?.abort()
    const ac = new AbortController()
    abortRef.current = ac
    evalOnce.current = null
    const roundId = id()
    const startedAt = Date.now()
    setCopied(false)
    setLive({
      ...idle(),
      roundId,
      prompt,
      status: 'thinking',
      startedAt,
      statusLabel: 'Request received',
      demoMode: true,
    })

    generateAnswer(prompt, ac.signal, (ev) => {
      setLive((s) => {
        if (s.roundId !== roundId) return s
        if (s.status === 'ai_ready' || s.status === 'revealing' || s.status === 'evaluating' || s.status === 'complete') {
          return s
        }
        return { ...s, statusLabel: ev.label }
      })
    })
      .then((gen) => {
        if (ac.signal.aborted) return
        setLive((s) => {
          if (s.roundId !== roundId) return s
          const aiCompletedAt = Date.now()
          const next: Live = {
            ...s,
            aiAnswer: gen.text,
            aiCompletedAt,
            demoMode: gen.demo,
            notice: gen.notice ?? s.notice,
            statusLabel: s.humanLockedAt ? 'Answer ready' : 'THE MACHINE HAS ANSWERED',
          }
          if (s.humanLockedAt) {
            next.status = 'revealing'
          } else {
            next.status = 'ai_ready'
          }
          return next
        })
      })
      .catch((err) => {
        if (err?.name === 'AbortError' || ac.signal.aborted) return
        setLive((s) => {
          if (s.roundId !== roundId) return s
          return {
            ...s,
            notice: 'Live request failed — Demo Mode completed the round.',
          }
        })
      })
  }, [])

  const lock = useCallback((input: { answer: string; confidence: number; blindSpot: string }) => {
    setLive((s) => {
      if (s.status !== 'thinking' && s.status !== 'ai_ready') return s
      if (!input.answer) return s
      const humanLockedAt = Date.now()
      const next: Live = {
        ...s,
        humanAnswer: input.answer,
        confidence: input.confidence,
        blindSpot: input.blindSpot,
        humanLockedAt,
      }
      if (s.aiCompletedAt && s.aiAnswer) {
        next.status = 'revealing'
        next.statusLabel = 'Answer ready'
      } else {
        next.status = 'human_locked'
        next.statusLabel = s.statusLabel || 'Agent working'
      }
      return next
    })
  }, [])

  useEffect(() => {
    if (live.status !== 'revealing') return
    const roundId = live.roundId
    const t1 = window.setTimeout(() => {
      setLive((s) => (s.roundId === roundId ? { ...s, showHuman: true } : s))
    }, 180)
    const t2 = window.setTimeout(() => {
      setLive((s) => (s.roundId === roundId ? { ...s, showMachine: true, status: 'evaluating' } : s))
    }, 820)
    return () => {
      window.clearTimeout(t1)
      window.clearTimeout(t2)
    }
  }, [live.status, live.roundId])

  useEffect(() => {
    if (live.status !== 'evaluating') return
    if (!live.aiAnswer || !live.humanAnswer || !live.humanLockedAt || !live.aiCompletedAt) return
    const token = live.roundId
    if (evalOnce.current === token) return
    evalOnce.current = token
    const ac = abortRef.current
    if (!ac) return

    evaluateRound(
      {
        prompt: live.prompt,
        humanAnswer: live.humanAnswer,
        confidence: live.confidence,
        blindSpot: live.blindSpot || undefined,
        aiAnswer: live.aiAnswer,
      },
      ac.signal,
    )
      .then((ev) => {
        if (ac.signal.aborted) return
        const speed = speedScore(live.humanLockedAt!, live.aiCompletedAt!)
        const result = finalizeEvaluation(ev.components, speed, ev.estimated)
        const round: Round = {
          id: live.roundId,
          prompt: live.prompt,
          humanAnswer: live.humanAnswer,
          confidence: live.confidence,
          blindSpot: live.blindSpot || undefined,
          aiAnswer: live.aiAnswer,
          startedAt: live.startedAt,
          aiCompletedAt: live.aiCompletedAt!,
          humanLockedAt: live.humanLockedAt!,
          result,
          demoMode: live.demoMode || ev.demo,
        }
        persist([round, ...loadHistory().filter((r) => r.id !== round.id)])
        setLive((s) => (s.roundId === token ? { ...s, result, status: 'complete', notice: ev.estimated && live.notice ? live.notice : s.notice } : s))
      })
      .catch((err) => {
        if (err?.name === 'AbortError') return
      })
  }, [live, persist])

  async function copy() {
    if (!live.result) return
    const round: Round = {
      id: live.roundId,
      prompt: live.prompt,
      humanAnswer: live.humanAnswer,
      confidence: live.confidence,
      blindSpot: live.blindSpot || undefined,
      aiAnswer: live.aiAnswer,
      startedAt: live.startedAt,
      aiCompletedAt: live.aiCompletedAt || Date.now(),
      humanLockedAt: live.humanLockedAt || Date.now(),
      result: live.result,
      demoMode: live.demoMode,
    }
    const text = formatResultCard(round, live.result)
    setCopied(true)
    window.setTimeout(() => setCopied(false), 1800)
    const fallback = () => {
      const ta = document.createElement('textarea')
      ta.value = text
      ta.setAttribute('readonly', '')
      ta.style.position = 'fixed'
      ta.style.left = '-9999px'
      document.body.appendChild(ta)
      ta.select()
      try {
        document.execCommand('copy')
      } finally {
        ta.remove()
      }
    }
    try {
      if (!navigator.clipboard?.writeText) {
        fallback()
        return
      }
      const ok = navigator.clipboard.writeText(text)
      const timeout = new Promise((_, reject) => window.setTimeout(() => reject(new Error('timeout')), 700))
      void Promise.race([ok, timeout]).catch(fallback)
    } catch {
      fallback()
    }
  }

  const statusTitle =
    live.status === 'ai_ready'
      ? 'THE MACHINE HAS ANSWERED'
      : live.status === 'human_locked'
        ? 'JUDGMENT LOCKED'
        : 'THE MACHINE IS THINKING'

  const showRace = live.status === 'thinking' || live.status === 'human_locked' || live.status === 'ai_ready'
  const showReveal =
    live.status === 'revealing' || live.status === 'evaluating' || live.status === 'complete'

  return (
    <div className="app">
      <div className="grain" aria-hidden="true" />
      <header className="topbar">
        <div className="brand-kicker">BTB // JUDGMENT ARENA</div>
        {live.demoMode ? (
          <div className="demo-pill" title="No live model endpoint connected">
            <i />
            DEMO MODE
          </div>
        ) : (
          <div className="demo-pill">
            <i style={{ background: 'var(--machine)' }} />
            LIVE AGENT
          </div>
        )}
      </header>
      <main className="shell">
        {live.status === 'idle' ? (
          <Welcome
            draft={draft}
            onDraft={setDraft}
            onStart={startRound}
            demoMode={live.demoMode}
            history={history}
            onClearHistory={() => persist([])}
          />
        ) : null}

        {showRace ? (
          <ThinkingRace
            key={live.roundId}
            prompt={live.prompt}
            statusTitle={statusTitle}
            statusLabel={
              live.status === 'ai_ready'
                ? 'Response concealed. Commit to see it.'
                : live.statusLabel
            }
            startedAt={live.startedAt}
            frozenAt={live.aiCompletedAt}
            machineReady={live.status === 'ai_ready'}
            locked={live.status === 'human_locked'}
            onLock={lock}
          />
        ) : null}

        {showReveal ? (
          <>
            <Reveal
              humanAnswer={live.humanAnswer}
              aiAnswer={live.aiAnswer}
              confidence={live.confidence}
              blindSpot={live.blindSpot}
              showHuman={live.showHuman}
              showMachine={live.showMachine}
              analyzing={live.status === 'evaluating' || (live.status === 'revealing' && live.showHuman)}
            />
            {live.status === 'complete' && live.result ? (
              <Results
                result={live.result}
                copied={copied}
                onRunBack={() => startRound(live.prompt)}
                onNew={() => {
                  abortRef.current?.abort()
                  setDraft('')
                  setLive(idle())
                }}
                onCopy={copy}
              />
            ) : null}
            {live.notice ? <p className="notice">{live.notice}</p> : null}
          </>
        ) : null}
      </main>
    </div>
  )
}
