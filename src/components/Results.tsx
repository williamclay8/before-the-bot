import type { EvaluationResult } from '../types'

const VERDICT_COPY: Record<EvaluationResult['verdict'], string> = {
  HUMAN_EDGE: 'YOU SAW WHAT IT MISSED.',
  MACHINE_EDGE: 'THE MACHINE FOUND THE BLIND SIDE.',
  DRAW: 'SPLIT DECISION. BOTH HELD THE LINE.',
}

type Props = {
  result: EvaluationResult
  copied: boolean
  onRunBack: () => void
  onNew: () => void
  onCopy: () => void
}

export function Results({ result, copied, onRunBack, onNew, onCopy }: Props) {
  const v = result.verdict.replace('_', ' ')
  return (
    <section className="verdict-block" aria-label="Results">
      <div className={`verdict ${result.verdict}`}>
        {v}
        {result.estimated ? <span className="verdict-mark">ESTIMATED COMPARISON</span> : null}
      </div>
      <p className="support" style={{ marginTop: 10 }}>
        {VERDICT_COPY[result.verdict]} Conceptual overlap {result.agreementPercent}% — not a claim of factual correctness.
      </p>
      <div className="score-row">
        <div className="score">
          <span>HUMAN</span>
          <b>{result.humanScore}</b>
        </div>
        <div className="score">
          <span>MACHINE</span>
          <b>{result.machineScore}</b>
        </div>
        <div className="score">
          <span>OVERLAP</span>
          <b>{result.agreementPercent}%</b>
        </div>
      </div>
      <div className="insights">
        <article className="insight human">
          <h3>YOU CAUGHT</h3>
          <p>{result.humanCaught}</p>
        </article>
        <article className="insight machine">
          <h3>THE AI CAUGHT</h3>
          <p>{result.aiCaught}</p>
        </article>
      </div>
      <div className="full-notes">
        <article className="note">
          <h3>SHARED GROUND</h3>
          <p>{result.sharedGround}</p>
        </article>
        <article className="note">
          <h3>CONFIDENCE CHECK</h3>
          <p>{result.confidenceCheck}</p>
        </article>
        <article className="note">
          <h3>THE BETTER NEXT QUESTION</h3>
          <p>{result.betterNextQuestion}</p>
        </article>
      </div>
      <div className="actions">
        <button className="btn" type="button" onClick={onRunBack}>
          RUN IT BACK
        </button>
        <button className="btn btn-ghost" type="button" onClick={onNew}>
          TRY A NEW QUESTION
        </button>
        <button className="btn btn-machine" type="button" onClick={onCopy}>
          COPY RESULT
        </button>
        {copied ? (
          <span className="copied" role="status">
            Copied to clipboard
          </span>
        ) : null}
      </div>
    </section>
  )
}
