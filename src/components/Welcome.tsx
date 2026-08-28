import { SUGGESTED_PROMPTS } from '../types'
import { computeMindprint } from '../storage/history'
import type { Round } from '../types'
import { MindprintPanel } from './MindprintPanel'

type Props = {
  draft: string
  onDraft: (v: string) => void
  onStart: (prompt: string) => void
  demoMode: boolean
  history: Round[]
  onClearHistory: () => void
}

export function Welcome({ draft, onDraft, onStart, demoMode, history, onClearHistory }: Props) {
  const mind = computeMindprint(history)
  return (
    <div className="welcome">
      <div>
        <div className="eyebrow">HUMAN / MACHINE JUDGMENT ARENA</div>
        <h1 className="title">BEFORE THE BOT</h1>
        <p className="tagline">Think before AI thinks for you.</p>
        <p className="support">
          Ask a question. Commit your judgment before the machine reveals its answer.
        </p>
        <form
          className="prompt-form"
          onSubmit={(e) => {
            e.preventDefault()
            const p = draft.trim()
            if (p) onStart(p)
          }}
        >
          <label className="sr-only" htmlFor="prompt">
            Question
          </label>
          <div className="prompt-box">
            <textarea
              id="prompt"
              value={draft}
              onChange={(e) => onDraft(e.target.value)}
              placeholder="Ask something that requires judgment…"
              onKeyDown={(e) => {
                if (e.key === 'Enter' && !e.shiftKey) {
                  e.preventDefault()
                  const p = draft.trim()
                  if (p) onStart(p)
                }
              }}
            />
          </div>
          <button className="btn" type="submit" disabled={!draft.trim()}>
            ENTER THE ARENA
          </button>
        </form>
        <div className="how" aria-label="How it works">
          <span>Ask</span>
          <span>Commit</span>
          <span>Reveal</span>
        </div>
        {demoMode ? (
          <p className="notice" role="status">
            Demo Mode is live — no account, no key. Same race. Simulated agent latency.
          </p>
        ) : null}
        {mind ? <MindprintPanel mind={mind} onClear={onClearHistory} /> : null}
      </div>
      <aside className="side">
        <div className="side-label">SUGGESTED PROMPTS</div>
        {SUGGESTED_PROMPTS.map((p) => (
          <button key={p} className="chip" type="button" onClick={() => onStart(p)}>
            {p}
          </button>
        ))}
      </aside>
    </div>
  )
}
