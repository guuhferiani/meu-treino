import { GoogleGenAI, Type } from '@google/genai'

export interface GerarTreinoPayload {
  objetivo?: string | null
  nivel_experiencia?: string | null
  dias_por_semana?: number | null
  duracao_media_min?: number | null
  restricoes_lesoes?: string[] | null
  equipamentos_disponiveis?: string | null
  observacoes?: string | null
  foco_desejado?: string | null
  quantidade_divisoes?: number | null
}

export interface SubstituirExercicioPayload {
  exercicio_atual: string
  aparelho_em_uso?: string
  grupo_muscular: string
  series?: number
  repeticoes?: string
  restricoes_lesoes?: string[] | null
  motivo?: string
}

const MODEL_NAME = 'gemini-2.5-flash'

function getClient(apiKey: string) {
  if (!apiKey || !apiKey.trim()) {
    throw new Error('GEMINI_API_KEY não configurada no servidor.')
  }
  return new GoogleGenAI({ apiKey: apiKey.trim() })
}

export async function generateWorkoutsWithGemini(
  payload: GerarTreinoPayload,
  apiKey: string,
) {
  const ai = getClient(apiKey)
  const divisoes = payload.quantidade_divisoes || payload.dias_por_semana || 3

  const prompt = `Você é um personal trainer especialista em musculação, hipertrofia e biomecânica no Brasil.
Gere uma divisão de treinos personalizada com ${divisoes} fichas (ex: Treino A, Treino B, etc.) com base no perfil abaixo:

- Objetivo principal: ${payload.objetivo || 'Hipertrofia e saúde geral'}
- Nível de experiência: ${payload.nivel_experiencia || 'Intermediário'}
- Dias disponíveis por semana: ${payload.dias_por_semana || divisoes}
- Tempo médio por treino: ${payload.duracao_media_min || 60} minutos
- Equipamentos disponíveis: ${payload.equipamentos_disponiveis || 'Academia completa'}
- Lesões ou restrições físicas: ${
    payload.restricoes_lesoes && payload.restricoes_lesoes.length > 0
      ? payload.restricoes_lesoes.join(', ')
      : 'Nenhuma'
  }
- Foco desejado neste ciclo: ${payload.foco_desejado || 'Equilibrado'}
- Observações adicionais: ${payload.observacoes || 'Nenhuma'}

Regras críticas:
- Respeite rigorosamente as lesões ou restrições informadas, evitando exercícios que sobrecarreguem áreas lesionadas.
- Adeque a quantidade de exercícios ao tempo disponível por treino.
- Use nomes de exercícios e aparelhos comuns em academias brasileiras.
- Responda estritamente no JSON estruturado.`

  const response = await ai.models.generateContent({
    model: MODEL_NAME,
    contents: prompt,
    config: {
      responseMimeType: 'application/json',
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          treinos: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                nome: { type: Type.STRING },
                foco_muscular: { type: Type.STRING },
                dia_semana: { type: Type.STRING },
                exercicios: {
                  type: Type.ARRAY,
                  items: {
                    type: Type.OBJECT,
                    properties: {
                      nome: { type: Type.STRING },
                      aparelho: { type: Type.STRING },
                      grupo_muscular: { type: Type.STRING },
                      series: { type: Type.INTEGER },
                      repeticoes: { type: Type.STRING },
                      descanso_seg: { type: Type.INTEGER },
                      observacoes: { type: Type.STRING },
                    },
                    required: [
                      'nome',
                      'aparelho',
                      'grupo_muscular',
                      'series',
                      'repeticoes',
                      'descanso_seg',
                    ],
                  },
                },
              },
              required: ['nome', 'foco_muscular', 'dia_semana', 'exercicios'],
            },
          },
        },
        required: ['treinos'],
      },
    },
  })

  const raw = response.text
  if (!raw) {
    throw new Error('Resposta vazia do Gemini.')
  }
  return JSON.parse(raw)
}

export async function substituteExerciseWithGemini(
  payload: SubstituirExercicioPayload,
  apiKey: string,
) {
  const ai = getClient(apiKey)

  const prompt = `Você é um personal trainer especialista em musculação e biomecânica no Brasil.
O aluno está treinando na academia agora e precisa substituir um exercício porque o aparelho está em uso (ou pelo motivo informado).

Dados do exercício atual:
- Exercício: ${payload.exercicio_atual}
- Aparelho/Equipamento indisponível: ${payload.aparelho_em_uso || payload.exercicio_atual}
- Grupo muscular alvo: ${payload.grupo_muscular}
- Prescrição original: ${payload.series || 3} séries de ${payload.repeticoes || '10-12'} repetições
- Motivo da substituição: ${payload.motivo || 'Aparelho em uso na academia'}
- Lesões ou restrições do aluno: ${
    payload.restricoes_lesoes && payload.restricoes_lesoes.length > 0
      ? payload.restricoes_lesoes.join(', ')
      : 'Nenhuma'
  }

Regras críticas:
- Retorne exatamente 3 opções equivalentes que trabalhem o mesmo grupo muscular (${payload.grupo_muscular}).
- Varie os equipamentos entre as 3 opções (ex: 1 com halteres/peso livre, 1 em polia/cabo ou barra, 1 em outro aparelho ou peso corporal) para garantir alternativa imediata mesmo com a academia cheia.
- Respeite rigorosamente as lesões/restrições do aluno.
- Use nomes comuns em academias brasileiras.
- Responda estritamente no JSON estruturado.`

  const response = await ai.models.generateContent({
    model: MODEL_NAME,
    contents: prompt,
    config: {
      responseMimeType: 'application/json',
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          opcoes: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                nome: { type: Type.STRING },
                aparelho: { type: Type.STRING },
                grupo_muscular: { type: Type.STRING },
                series: { type: Type.INTEGER },
                repeticoes: { type: Type.STRING },
                descanso_seg: { type: Type.INTEGER },
                motivo_equivalencia: { type: Type.STRING },
                dica_execucao: { type: Type.STRING },
              },
              required: [
                'nome',
                'aparelho',
                'grupo_muscular',
                'series',
                'repeticoes',
                'descanso_seg',
                'motivo_equivalencia',
                'dica_execucao',
              ],
            },
          },
        },
        required: ['opcoes'],
      },
    },
  })

  const raw = response.text
  if (!raw) {
    throw new Error('Resposta vazia do Gemini.')
  }
  return JSON.parse(raw)
}
