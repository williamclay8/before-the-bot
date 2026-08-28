import { useEffect, useState } from 'react'
import { formatMs } from '../lib/text'

export function Timer({ startedAt, frozenAt }: { startedAt: number; frozenAt: number | null }) {
  const [now, setNow] = useState(() => Date.now())

  useEffect(() => {
    if (frozenAt) return
    const id = window.setInterval(() => setNow(Date.now()), 100)
    return () => window.clearInterval(id)
  }, [frozenAt])

  const ms = Math.max(0, (frozenAt ?? now) - startedAt)
  return (
    <div className={`timer ${frozenAt ? 'stopped' : ''}`} aria-label="Elapsed time">
      {formatMs(ms)}
    </div>
  )
}
