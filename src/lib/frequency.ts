import { neon } from '@/lib/neon'
import { getTodayISO } from '@/lib/utils'
import type { PerfilTreino, SessaoTreino, Treino } from '@/types/database'

export interface FrequencyStatus {
  diasSemTreinar: number | null
  treinosUltimos30Dias: number
  limiteDias: number
  inativo: boolean
  resetAppliedNow: boolean
  ultimoResetCargas: string | null
}

export function calculateDaysSince(dateStr: string): number {
  const clean = dateStr.split('T')[0]
  const [y, m, d] = clean.split('-').map(Number)
  if (!y || !m || !d) return 0
  const target = new Date(y, m - 1, d)
  const now = new Date()
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate())
  const diffMs = today.getTime() - target.getTime()
  return Math.max(0, Math.floor(diffMs / 86400000))
}

export function getWorkoutsLast30Days(sessoes: SessaoTreino[]): number {
  return sessoes.filter((s) => calculateDaysSince(s.data_treino) <= 30).length
}

export async function resetLoadsForUser(userId: string, treinos: Treino[]): Promise<string> {
  const today = getTodayISO()

  await Promise.all(
    treinos
      .filter((t) => t.exercicios?.some((ex) => ex.carga_kg != null))
      .map((t) =>
        neon
          .from('treinos')
          .update({
            exercicios: t.exercicios.map((ex) => ({ ...ex, carga_kg: null })),
          })
          .eq('id', t.id),
      ),
  )

  await neon.from('perfis_treino').upsert(
    {
      usuario_id: userId,
      ultimo_reset_cargas: today,
      updated_at: new Date().toISOString(),
    },
    { onConflict: 'usuario_id' },
  )

  return today
}

export async function evaluateFrequencyAndAutoReset(params: {
  userId: string
  treinos: Treino[]
  sessoes: SessaoTreino[]
  perfil: PerfilTreino | null
}): Promise<FrequencyStatus> {
  const { userId, treinos, sessoes, perfil } = params
  const limiteDias = perfil?.dias_limite_inatividade ?? 14
  const treinosUltimos30Dias = getWorkoutsLast30Days(sessoes)
  const ultimaSessao = sessoes[0]

  if (!ultimaSessao) {
    return {
      diasSemTreinar: null,
      treinosUltimos30Dias: 0,
      limiteDias,
      inativo: false,
      resetAppliedNow: false,
      ultimoResetCargas: perfil?.ultimo_reset_cargas ?? null,
    }
  }

  const diasSemTreinar = calculateDaysSince(ultimaSessao.data_treino)
  const inativo = diasSemTreinar >= limiteDias
  const alreadyResetAfterLastWorkout =
    Boolean(perfil?.ultimo_reset_cargas) &&
    (perfil?.ultimo_reset_cargas ?? '') >= ultimaSessao.data_treino.split('T')[0]

  if (inativo && !alreadyResetAfterLastWorkout) {
    const today = await resetLoadsForUser(userId, treinos)
    return {
      diasSemTreinar,
      treinosUltimos30Dias,
      limiteDias,
      inativo: true,
      resetAppliedNow: true,
      ultimoResetCargas: today,
    }
  }

  return {
    diasSemTreinar,
    treinosUltimos30Dias,
    limiteDias,
    inativo,
    resetAppliedNow: false,
    ultimoResetCargas: perfil?.ultimo_reset_cargas ?? null,
  }
}
