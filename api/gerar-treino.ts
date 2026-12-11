import type { IncomingMessage, ServerResponse } from 'node:http'
import { generateWorkoutsWithGemini, type GerarTreinoPayload } from './_gemini'

interface VercelReq extends IncomingMessage {
  method?: string
  body?: GerarTreinoPayload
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
    const data = await generateWorkoutsWithGemini(req.body || {}, apiKey)
    res.status(200).json(data)
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Erro ao gerar treinos com IA.'
    res.status(500).json({ error: message })
  }
}
