import { useEffect, useMemo, useState } from 'react'
import { ANSWER_HARD, ANSWER_SOFT } from '../types'
import { confidenceLabel } from '../lib/text'
import { Timer } from './Timer'

const DARES = [
  'One sentence you’d defend to a skeptic.',
  'Name the number that would reverse you.',
  'No outline is coming. Write anyway.',
  'If you’re hedging, put the hedge in the blind spot.',
  'Beat the machine to a decision, not a paragraph.',
  'The reveal is locked until you are.',
]

function clampNum(v: string): number {
  const n = Number(v)
  if (!Number.isFinite(n)) return 0
  return Math.min(100, Math.max(0, Math.round(n)))
}

type Props = {
  prompt: string
  statusTitle: string
  statusLabel: string
  startedAt: number
  frozenAt: number | null
  machineReady: boolean
  locked: boolean
  onLock: (input: { answer: string; confidence: number; blindSpot: string }) => void
}

export function ThinkingRace({
  prompt,
  statusTitle,
  statusLabel,
  startedAt,
  frozenAt,
  machineReady,
  locked,
  onLock,
}: Props) {
  const [answer, setAnswer] = useState('')
  const [confidence, setConfidence] = useState(60)
  const [blindSpot, setBlindSpot] = useState('')
  const [snap, setSnap] = useState(false)
  const [dare, setDare] = useState(0)

  useEffect(() => {
    if (locked) setSnap(true)
  }, [locked])

  useEffect(() => {
    if (locked || machineReady) return
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
    const id = window.setInterval(() => setDare((d) => (d + 1) % DARES.length), 3200)
    return () => window.clearInterval(id)
  }, [locked, machineReady])

  const overSoft = answer.length > ANSWER_SOFT
  const canLock = answer.trim().length > 0 && !locked
  const label = useMemo(() => confidenceLabel(confidence), [confidence])

  return (
    <div className={`race ${snap ? 'locked-snap' : ''}`}>
      {!locked && !machineReady ? <div className="scan" aria-hidden="true" /> : null}
      <div className="race-top">
        <div className="status-cluster">
          <span
            className={`light ${locked && !machineReady ? 'locked' : machineReady ? 'ready' : ''}`}
            aria-hidden="true"
          />
          <div>
            <div className="status-title">{statusTitle}</div>
            <div className="status-sub" aria-live="polite">
              {statusLabel}
            </div>
          </div>
        </div>
        <Timer startedAt={startedAt} frozenAt={frozenAt} />
      </div>

      <div className="race-grid">
        <div className={machineReady && !locked ? 'pressure' : undefined} style={{ padding: machineReady && !locked ? 12 : 0 }}>
          <div className="race-copy">
            <h2>What do you believe?</h2>
            <p>Commit before you see the machine’s answer.</p>
          </div>
          <p className="dare" aria-live="polite">
            {machineReady ? 'THE MACHINE HAS ANSWERED. Still hidden. Finish.' : DARES[dare]}
          </p>
          <p className="prompt-chip">{prompt}</p>

          <div className="field">
            <div className="label-row">
              <label htmlFor="human-answer">Your answer</label>
              <span className={overSoft ? 'over-soft' : undefined}>
                {answer.length}/{ANSWER_HARD}
              </span>
            </div>
            <textarea
              id="human-answer"
              value={answer}
              maxLength={ANSWER_HARD}
              disabled={locked}
              onChange={(e) => setAnswer(e.target.value)}
              placeholder="One concise statement."
            />
          </div>

          <div className="field">
            <div className="label-row">
              <label htmlFor="confidence">Confidence</label>
              <span>{label}</span>
            </div>
            <input
              id="confidence"
              className="slider"
              type="range"
              min={0}
              max={100}
              value={confidence}
              disabled={locked}
              onChange={(e) => setConfidence(Number(e.target.value))}
            />
            <div className="conf-read">
              <label className="sr-only" htmlFor="confidence-num">
                Confidence percent
              </label>
              <input
                id="confidence-num"
                className="conf-num"
                type="number"
                min={0}
                max={100}
                value={confidence}
                disabled={locked}
                onChange={(e) => setConfidence(clampNum(e.target.value))}
              />
              <span className="conf-lab">{label}</span>
            </div>
          </div>

          <div className="field">
            <div className="label-row">
              <label htmlFor="blind">What could make you wrong?</label>
              <span>optional</span>
            </div>
            <input
              id="blind"
              type="text"
              value={blindSpot}
              disabled={locked}
              maxLength={240}
              onChange={(e) => setBlindSpot(e.target.value)}
              placeholder="One assumption, risk, or missing fact."
            />
          </div>

          <div className="lock-row">
            {locked ? (
              <div className="stamp">JUDGMENT LOCKED</div>
            ) : (
              <button
                className="btn"
                type="button"
                disabled={!canLock}
                onClick={() => onLock({ answer: answer.trim(), confidence, blindSpot: blindSpot.trim() })}
              >
                LOCK MY JUDGMENT
              </button>
            )}
            <span className="aside-note">{locked ? 'Waiting on the machine is allowed. Changing your mind is not.' : 'DON’T WAIT. DECIDE.'}</span>
          </div>
        </div>

        <aside className="meter-col">
          <div className="ring-wrap" aria-hidden="true">
            <div className="ring" />
            <div className="ring-label">{machineReady ? 'THE MACHINE HAS ANSWERED' : 'COMMIT BEFORE THE REVEAL.'}</div>
          </div>
          <p className="aside-note">
            The machine is working in the dark. No tokens. No outline. Your call has to stand on its own.
          </p>
        </aside>
      </div>
    </div>
  )
}
