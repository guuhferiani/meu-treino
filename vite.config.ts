import path from 'node:path'
import type { IncomingMessage } from 'node:http'
import { defineConfig, loadEnv, type Plugin } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import {
  generateWorkoutsWithGemini,
  substituteExerciseWithGemini,
} from './api/_gemini'

function readJsonBody(req: IncomingMessage): Promise<Record<string, unknown>> {
  return new Promise((resolve, reject) => {
    let raw = ''
    req.on('data', (chunk) => {
      raw += chunk
    })
    req.on('end', () => {
      try {
        resolve(raw ? JSON.parse(raw) : {})
      } catch (err) {
        reject(err)
      }
    })
    req.on('error', reject)
  })
}

function localApiPlugin(geminiApiKey: string): Plugin {
  return {
    name: 'meu-treino-local-api',
    configureServer(server) {
      server.middlewares.use(async (req, res, next) => {
        if (req.method !== 'POST') return next()
        if (req.url !== '/api/gerar-treino' && req.url !== '/api/substituir-exercicio') {
          return next()
        }

        res.setHeader('Content-Type', 'application/json; charset=utf-8')
        try {
          const body = await readJsonBody(req)
          const key = geminiApiKey || process.env.GEMINI_API_KEY || ''
          const result =
            req.url === '/api/gerar-treino'
              ? await generateWorkoutsWithGemini(body, key)
              : await substituteExerciseWithGemini(
                  body as unknown as Parameters<typeof substituteExerciseWithGemini>[0],
                  key,
                )
          res.statusCode = 200
          res.end(JSON.stringify(result))
        } catch (err) {
          res.statusCode = 500
          const message = err instanceof Error ? err.message : 'Erro interno na API local.'
          res.end(JSON.stringify({ error: message }))
        }
      })
    },
  }
}

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), '')
  return {
    plugins: [react(), tailwindcss(), localApiPlugin(env.GEMINI_API_KEY || '')],
    resolve: {
      alias: {
        '@': path.resolve(__dirname, './src'),
      },
    },
  }
})
