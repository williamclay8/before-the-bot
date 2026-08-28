import type { Mindprint } from '../types'

type Props = {
  mind: Mindprint
  onClear: () => void
}

export function MindprintPanel({ mind, onClear }: Props) {
  return (
    <section className="mind" aria-label="Mindprint">
      <h2>Mindprint</h2>
      <div className="mind-grid">
        <div className="stat">
          <b>{mind.roundsCompleted}</b>
          <span>ROUNDS</span>
        </div>
        <div className="stat">
          <b>{mind.humanEdge}</b>
          <span>HUMAN EDGE</span>
        </div>
        <div className="stat">
          <b>{mind.draw}</b>
          <span>DRAW</span>
        </div>
        <div className="stat">
          <b>{mind.machineEdge}</b>
          <span>MACHINE EDGE</span>
        </div>
        <div className="stat">
          <b>{mind.averageConfidence}%</b>
          <span>AVG CONF</span>
        </div>
        <div className="stat">
          <b>{mind.averageHumanScore}</b>
          <span>AVG HUMAN</span>
        </div>
      </div>
      <p className="pattern" style={{ marginTop: 10 }}>
        Early lock {mind.earlyLockPercent}%
      </p>
      <p className="pattern">{mind.pattern}</p>
      <button
        className="linkish"
        type="button"
        onClick={() => {
          if (window.confirm('Clear local Mindprint and round history?')) onClear()
        }}
      >
        Clear history
      </button>
    </section>
  )
}
