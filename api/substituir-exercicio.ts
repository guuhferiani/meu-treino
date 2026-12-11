import type { IncomingMessage, ServerResponse } from 'node:http'
import { substituteExerciseWithGemini, type SubstituirExercicioPayload } from './_gemini'

interface VercelReq extends IncomingMessage {
  method?: string
  body?: SubstituirExercicioPayload
}

interface VercelRes extends ServerResponse {
  status: (code: number) => VercelRes
  json: (data: unknown) => void
}

export default async function handler(req: VercelReq, res: VercelRes) {
  if (req.method !== 'POST') {
    res.status(405).json({ error: 'Método não permitido.' })
    return
  }

  try {
    const apiKey = process.env.GEMINI_API_KEY || ''
    const payload = req.body
    if (!payload || !payload.exercicio_atual || !payload.grupo_muscular) {
      res.status(400).json({ error: 'Dados do exercício são obrigatórios.' })
      return
    }
    const data = await substituteExerciseWithGemini(payload, apiKey)
    res.status(200).json(data)
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Erro ao buscar substituições com IA.'
    res.status(500).json({ error: message })
  }
}
