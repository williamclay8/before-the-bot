import { defineConfig, type Plugin } from 'vite'
import react from '@vitejs/plugin-react'

function optionalAiProxy(): Plugin {
  return {
    name: 'optional-ai-proxy',
    configureServer(server) {
      const handle = async (req: import('http').IncomingMessage, res: import('http').ServerResponse, next: () => void) => {
        const url = req.url || ''
        if (!url.startsWith('/api/')) return next()

        const base = process.env.AI_API_BASE_URL
        const key = process.env.AI_API_KEY
        const model = process.env.AI_MODEL || 'gpt-4o-mini'

        if (url.startsWith('/api/health')) {
          res.setHeader('content-type', 'application/json')
          res.end(JSON.stringify({ live: Boolean(base && key), demo: !(base && key) }))
          return
        }

        if (!base || !key) {
          res.statusCode = 204
          res.end()
          return
        }

        if (req.method !== 'POST') {
          res.statusCode = 405
          res.end()
          return
        }

        const chunks: Buffer[] = []
        for await (const chunk of req) chunks.push(chunk as Buffer)
        const body = Buffer.concat(chunks).toString('utf8')

        try {
          const payload = JSON.parse(body || '{}')
          const isEval = url.startsWith('/api/evaluate')
          const messages = isEval
            ? [
                {
                  role: 'system',
                  content:
                    'Compare the two answers as a neutral reasoning judge. Do not assume the AI answer is correct. Evaluate relevance, explicit reasoning, useful qualifications, and considerations unique to either side. Do not reward length by itself. For subjective questions, assess decision quality rather than ideological agreement. Refer only to claims actually present. Return only valid structured data.',
                },
                {
                  role: 'user',
                  content: JSON.stringify(payload),
                },
              ]
            : [
                {
                  role: 'system',
                  content:
                    'Answer the user with clear, qualified judgment. Be concise and concrete. Do not reveal hidden chain-of-thought. Do not mention being an evaluator or a demo.',
                },
                { role: 'user', content: String(payload.prompt || '') },
              ]

          const r = await fetch(`${base.replace(/\/$/, '')}/chat/completions`, {
            method: 'POST',
            headers: {
              'content-type': 'application/json',
              authorization: `Bearer ${key}`,
            },
            body: JSON.stringify({
              model,
              temperature: isEval ? 0.2 : 0.4,
              messages,
              ...(isEval
                ? {
                    response_format: { type: 'json_object' },
                  }
                : {}),
            }),
          })

          if (!r.ok) {
            res.statusCode = 502
            res.end()
            return
          }
          const data = (await r.json()) as { choices?: Array<{ message?: { content?: string } }> }
          const text = data?.choices?.[0]?.message?.content ?? ''
          res.setHeader('content-type', 'application/json')
          res.end(JSON.stringify({ text }))
        } catch {
          res.statusCode = 502
          res.end()
        }
      }

      server.middlewares.use(handle)
    },
  }
}

export default defineConfig({
  base: './',
  plugins: [react(), optionalAiProxy()],
  server: { port: 5173, host: true },
  preview: { port: 4173, host: true },
})
