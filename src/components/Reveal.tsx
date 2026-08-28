import { useState } from 'react'
import { excerpt } from '../lib/text'

type Props = {
  humanAnswer: string
  aiAnswer: string
  confidence: number
  blindSpot?: string
  showHuman: boolean
  showMachine: boolean
  analyzing: boolean
}

export function Reveal({
  humanAnswer,
  aiAnswer,
  confidence,
  blindSpot,
  showHuman,
  showMachine,
  analyzing,
}: Props) {
  const [expandH, setExpandH] = useState(false)
  const [expandM, setExpandM] = useState(false)
  const hLong = humanAnswer.length > 420
  const mLong = aiAnswer.length > 420
  const hText = expandH || !hLong ? humanAnswer : excerpt(humanAnswer, 420)
  const mText = expandM || !mLong ? aiAnswer : excerpt(aiAnswer, 420)

  return (
    <div>
      <div className="reveal-head">
        <div>
          <div className="eyebrow">REVEAL</div>
          <h2 className="title" style={{ fontSize: 'clamp(36px, 5vw, 56px)' }}>
            Both sides, now.
          </h2>
        </div>
      </div>
      <div className="cards">
        <article className={`card human ${showHuman ? 'fade-in' : ''}`} style={{ opacity: showHuman ? 1 : 0.15 }}>
          <div className="card-kicker">HUMAN</div>
          <div className="card-body">{showHuman ? hText : '—'}</div>
          {showHuman && hLong ? (
            <button className="linkish" type="button" onClick={() => setExpandH((v) => !v)}>
              {expandH ? 'Collapse' : 'Expand'}
            </button>
          ) : null}
          {showHuman ? (
            <p className="aside-note" style={{ marginTop: 12 }}>
              Confidence {confidence}%{blindSpot ? ` · Blind spot: ${blindSpot}` : ''}
            </p>
          ) : null}
        </article>
        <article className={`card machine ${showMachine ? 'fade-in delay' : ''}`} style={{ opacity: showMachine ? 1 : 0.15 }}>
          <div className="card-kicker">MACHINE</div>
          <div className="card-body">{showMachine ? mText : 'Concealed until the lock and the answer both exist.'}</div>
          {showMachine && mLong ? (
            <button className="linkish" type="button" onClick={() => setExpandM((v) => !v)}>
              {expandM ? 'Collapse' : 'Expand'}
            </button>
          ) : null}
        </article>
      </div>
      {analyzing ? (
        <div className="analyze" aria-live="polite">
          <span>ANALYZING THE GAP</span>
          <span>NO SECOND WAITING ROOM</span>
        </div>
      ) : null}
    </div>
  )
}
