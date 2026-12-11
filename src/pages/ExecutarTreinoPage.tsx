import { useEffect, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import {
  ArrowLeft,
  Check,
  CheckCircle2,
  Clock,
  Loader2,
  RefreshCw,
  Sparkles,
  Timer,
  X,
} from 'lucide-react'
import { neon } from '@/lib/neon'
import { useAuth } from '@/contexts/AuthContext'
import { getTodayISO } from '@/lib/utils'
import { evaluateFrequencyAndAutoReset } from '@/lib/frequency'
import type {
  Exercicio,
  ExercicioExecutado,
  OpcaoSubstituicaoIA,
  PerfilTreino,
  SessaoTreino,
  SubstituicaoRegistrada,
  Treino,
} from '@/types/database'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input, Label } from '@/components/ui/input'
import { Badge } from '@/components/ui/badge'
import { Alert } from '@/components/ui/alert'

interface ActiveExercise extends Exercicio {
  seriesDone: boolean[]
  cargaAtual: string
  repsAtual: string
  substituido?: boolean
  exercicioOriginal?: string
}

export function ExecutarTreinoPage() {
  const { id } = useParams()
  const { user } = useAuth()
  const navigate = useNavigate()

  const [treino, setTreino] = useState<Treino | null>(null)
  const [perfil, setPerfil] = useState<PerfilTreino | null>(null)
  const [exercises, setExercises] = useState<ActiveExercise[]>([])
  const [substituicoes, setSubstituicoes] = useState<SubstituicaoRegistrada[]>([])
  const [loading, setLoading] = useState(true)
  const [startedAt] = useState(() => Date.now())
  const [rpe, setRpe] = useState(8)
  const [observacoes, setObservacoes] = useState('')
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [safeReturnWarning, setSafeReturnWarning] = useState<string | null>(null)

  // Rest timer
  const [restSeconds, setRestSeconds] = useState<number | null>(null)

  // Substitution modal state
  const [subTargetIdx, setSubTargetIdx] = useState<number | null>(null)
  const [subMotivo, setSubMotivo] = useState('Aparelho em uso na academia')
  const [subLoading, setSubLoading] = useState(false)
  const [subError, setSubError] = useState<string | null>(null)
  const [subOptions, setSubOptions] = useState<OpcaoSubstituicaoIA[] | null>(null)
  const [alsoUpdateFicha, setAlsoUpdateFicha] = useState(false)

  useEffect(() => {
    if (!id || !user) return
    async function load() {
      setLoading(true)
      const [treinoRes, perfilRes, sessoesRes] = await Promise.all([
        neon
          .from('treinos')
          .select('*')
          .eq('id', id!)
          .eq('usuario_id', user!.id)
          .maybeSingle(),
        neon.from('perfis_treino').select('*').eq('usuario_id', user!.id).maybeSingle(),
        neon
          .from('sessoes_treino')
          .select('*')
          .eq('usuario_id', user!.id)
          .order('data_treino', { ascending: false })
          .limit(5),
      ])

      const t = treinoRes.data as Treino | null
      if (!t) {
        setError('Treino não encontrado.')
        setLoading(false)
        return
      }
      const p = (perfilRes.data as PerfilTreino) || null
      const sessoes = (sessoesRes.data as SessaoTreino[]) || []
      const status = await evaluateFrequencyAndAutoReset({
        userId: user!.id,
        treinos: [t],
        sessoes,
        perfil: p,
      })

      if (status.inativo) {
        setSafeReturnWarning(
          `Retorno seguro: você ficou ${status.diasSemTreinar} dias sem treinar. As cargas foram zeradas para evitar lesões — comece leve!`,
        )
      }

      setTreino(t)
      setPerfil(p)
      setExercises(
        (t.exercicios || []).map((ex) => ({
          ...ex,
          carga_kg: status.inativo ? null : ex.carga_kg,
          seriesDone: Array.from({ length: Math.max(1, ex.series || 3) }, () => false),
          cargaAtual: !status.inativo && ex.carga_kg != null ? String(ex.carga_kg) : '',
          repsAtual: ex.repeticoes || '10-12',
        })),
      )
      setLoading(false)
    }
    load()
  }, [id, user])

  useEffect(() => {
    if (restSeconds === null || restSeconds <= 0) return
    const timer = window.setInterval(() => {
      setRestSeconds((prev) => (prev !== null && prev > 1 ? prev - 1 : null))
    }, 1000)
    return () => window.clearInterval(timer)
  }, [restSeconds])

  function toggleSerie(exIdx: number, serieIdx: number) {
    setExercises((prev) =>
      prev.map((ex, i) => {
        if (i !== exIdx) return ex
        const nextDone = ex.seriesDone.map((d, si) => (si === serieIdx ? !d : d))
        if (!ex.seriesDone[serieIdx]) {
          setRestSeconds(ex.descanso_seg || 60)
        }
        return { ...ex, seriesDone: nextDone }
      }),
    )
  }

  function openSubModal(idx: number) {
    setSubTargetIdx(idx)
    setSubMotivo('Aparelho em uso na academia')
    setSubError(null)
    setSubOptions(null)
    setAlsoUpdateFicha(false)
  }

  async function handleFetchSubstitutions() {
    if (subTargetIdx === null) return
    const target = exercises[subTargetIdx]
    if (!target) return

    setSubLoading(true)
    setSubError(null)
    setSubOptions(null)

    try {
      const response = await fetch('/api/substituir-exercicio', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          exercicio_atual: target.nome,
          aparelho_em_uso: target.aparelho || target.nome,
          grupo_muscular: target.grupo_muscular,
          series: target.series,
          repeticoes: target.repeticoes,
          restricoes_lesoes: perfil?.restricoes_lesoes || [],
          motivo: subMotivo,
        }),
      })
      const data = await response.json()
      if (!response.ok || !Array.isArray(data?.opcoes)) {
        throw new Error(data?.error || 'Resposta inválida da IA.')
      }
      setSubOptions(data.opcoes)
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Erro ao consultar Gemini.'
      setSubError(`Não foi possível obter recomendações (${msg}). Tente novamente.`)
    } finally {
      setSubLoading(false)
    }
  }

  async function applySubstitution(option: OpcaoSubstituicaoIA) {
    if (subTargetIdx === null || !treino) return
    const original = exercises[subTargetIdx]

    const reg: SubstituicaoRegistrada = {
      exercicio_original: original.nome,
      aparelho_original: original.aparelho || original.nome,
      exercicio_substituto: option.nome,
      aparelho_substituto: option.aparelho,
      motivo: subMotivo,
    }
    setSubstituicoes((prev) => [...prev, reg])

    const updatedExercises = exercises.map((ex, idx) => {
      if (idx !== subTargetIdx) return ex
      return {
        ...ex,
        nome: option.nome,
        aparelho: option.aparelho,
        grupo_muscular: option.grupo_muscular,
        series: option.series || ex.series,
        repeticoes: option.repeticoes || ex.repeticoes,
        descanso_seg: option.descanso_seg || ex.descanso_seg,
        observacoes: option.dica_execucao,
        seriesDone: Array.from(
          { length: Math.max(1, option.series || ex.series || 3) },
          () => false,
        ),
        repsAtual: option.repeticoes || ex.repsAtual,
        substituido: true,
        exercicioOriginal: original.exercicioOriginal || original.nome,
      }
    })

    setExercises(updatedExercises)

    if (alsoUpdateFicha) {
      const fichaExercicios: Exercicio[] = updatedExercises.map((ex) => ({
        id: ex.id,
        nome: ex.nome,
        aparelho: ex.aparelho,
        grupo_muscular: ex.grupo_muscular,
        series: ex.series,
        repeticoes: ex.repeticoes,
        carga_kg: ex.cargaAtual ? Number(ex.cargaAtual) : ex.carga_kg ?? null,
        descanso_seg: ex.descanso_seg,
        observacoes: ex.observacoes ?? null,
      }))
      await neon.from('treinos').update({ exercicios: fichaExercicios }).eq('id', treino.id)
    }

    setSubTargetIdx(null)
    setSubOptions(null)
  }

  async function handleFinishWorkout() {
    if (!user || !treino) return
    setSaving(true)
    setError(null)

    const duracaoMinutos = Math.max(1, Math.round((Date.now() - startedAt) / 60000))
    const executados: ExercicioExecutado[] = exercises.map((ex) => ({
      id: ex.id,
      nome: ex.nome,
      aparelho: ex.aparelho,
      grupo_muscular: ex.grupo_muscular,
      series_planejadas: ex.series,
      series_concluidas: ex.seriesDone.filter(Boolean).length,
      repeticoes: ex.repsAtual,
      carga_kg: ex.cargaAtual ? Number(ex.cargaAtual) : null,
      substituido: ex.substituido,
      exercicio_original: ex.exercicioOriginal,
    }))

    const { error: saveError } = await neon.from('sessoes_treino').insert({
      usuario_id: user.id,
      treino_id: treino.id,
      nome_treino: treino.nome,
      data_treino: getTodayISO(),
      duracao_minutos: duracaoMinutos,
      percepcao_esforco: rpe,
      detalhes: {
        exercicios: executados,
        substituicoes,
      },
      observacoes: observacoes.trim() || null,
    })

    setSaving(false)
    if (saveError) {
      setError('Erro ao salvar sessão de treino. Tente novamente.')
      return
    }
    navigate('/evolucao')
  }

  if (loading) {
    return <p className="text-sm text-slate-400">Preparando seu treino...</p>
  }

  if (!treino) {
    return <Alert variant="destructive">{error || 'Treino não encontrado.'}</Alert>
  }

  const totalSeries = exercises.reduce((acc, ex) => acc + ex.seriesDone.length, 0)
  const doneSeries = exercises.reduce(
    (acc, ex) => acc + ex.seriesDone.filter(Boolean).length,
    0,
  )

  return (
    <div className="space-y-5 pb-20">
      {/* Top Bar */}
      <div className="flex items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <Button variant="ghost" size="icon" onClick={() => navigate('/treinos')}>
            <ArrowLeft className="h-5 w-5" />
          </Button>
          <div>
            <h1 className="text-xl sm:text-2xl font-extrabold text-white">{treino.nome}</h1>
            <p className="text-xs text-emerald-400 font-semibold">
              {doneSeries} de {totalSeries} séries concluídas
            </p>
          </div>
        </div>

        {restSeconds !== null && (
          <button
            onClick={() => setRestSeconds(null)}
            className="flex items-center gap-1.5 rounded-full bg-amber-500/20 border border-amber-500/40 px-3.5 py-1.5 text-xs font-bold text-amber-300 animate-pulse cursor-pointer"
          >
            <Timer className="h-4 w-4" />
            Descanso: {restSeconds}s (fechar)
          </button>
        )}
      </div>

      {error && <Alert variant="destructive">{error}</Alert>}
      {safeReturnWarning && (
        <Alert className="border-amber-500/40 bg-amber-500/10 text-amber-200">
          {safeReturnWarning}
        </Alert>
      )}

      {/* Exercises */}
      <div className="space-y-4">
        {exercises.map((ex, idx) => (
          <Card
            key={ex.id + idx}
            className={ex.substituido ? 'border-amber-500/40' : undefined}
          >
            <CardHeader className="pb-3">
              <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
                <div className="space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <CardTitle className="text-base sm:text-lg">{ex.nome}</CardTitle>
                    <Badge variant="emerald">{ex.grupo_muscular}</Badge>
                    {ex.substituido && <Badge variant="amber">Substituído via IA</Badge>}
                  </div>
                  <p className="text-xs text-slate-400">
                    Aparelho: <span className="text-slate-200 font-medium">{ex.aparelho || 'Livre'}</span>{' '}
                    • Descanso: {ex.descanso_seg}s
                  </p>
                  {ex.observacoes && (
                    <p className="text-xs text-cyan-300/90 pt-0.5">{ex.observacoes}</p>
                  )}
                </div>

                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  className="shrink-0 border-amber-500/40 text-amber-300 hover:bg-amber-500/10"
                  onClick={() => openSubModal(idx)}
                >
                  <RefreshCw className="h-3.5 w-3.5" />
                  Aparelho em uso? Substituir
                </Button>
              </div>
            </CardHeader>

            <CardContent className="space-y-4">
              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1">
                  <Label>Carga (kg)</Label>
                  <Input
                    type="number"
                    step="0.5"
                    placeholder="Ex: 20"
                    value={ex.cargaAtual}
                    onChange={(e) =>
                      setExercises((prev) =>
                        prev.map((item, i) =>
                          i === idx ? { ...item, cargaAtual: e.target.value } : item,
                        ),
                      )
                    }
                  />
                </div>
                <div className="space-y-1">
                  <Label>Repetições</Label>
                  <Input
                    value={ex.repsAtual}
                    onChange={(e) =>
                      setExercises((prev) =>
                        prev.map((item, i) =>
                          i === idx ? { ...item, repsAtual: e.target.value } : item,
                        ),
                      )
                    }
                  />
                </div>
              </div>

              {/* Checklist de séries */}
              <div className="space-y-2">
                <Label>Séries</Label>
                <div className="flex flex-wrap gap-2">
                  {ex.seriesDone.map((done, sIdx) => (
                    <button
                      key={sIdx}
                      type="button"
                      onClick={() => toggleSerie(idx, sIdx)}
                      className={`flex items-center gap-1.5 rounded-xl border px-3.5 py-2 text-xs font-bold transition-all cursor-pointer ${
                        done
                          ? 'border-emerald-500 bg-emerald-500 text-slate-950 shadow-md shadow-emerald-500/20'
                          : 'border-slate-700 bg-slate-950/70 text-slate-300 hover:border-slate-500'
                      }`}
                    >
                      <Check className="h-3.5 w-3.5" />
                      Série {sIdx + 1}
                    </button>
                  ))}
                  <button
                    type="button"
                    onClick={() => setRestSeconds(ex.descanso_seg || 60)}
                    className="flex items-center gap-1 rounded-xl border border-slate-800 bg-slate-800/70 px-3 py-2 text-xs font-semibold text-slate-300 hover:text-white cursor-pointer"
                  >
                    <Clock className="h-3.5 w-3.5 text-emerald-400" />
                    {ex.descanso_seg}s
                  </button>
                </div>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      {/* Finish Card */}
      <Card className="border-emerald-500/30">
        <CardContent className="pt-6 space-y-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-2">
              <Label>Esforço percebido (RPE 1 a 10)</Label>
              <Input
                type="number"
                min={1}
                max={10}
                value={rpe}
                onChange={(e) => setRpe(Number(e.target.value) || 8)}
              />
            </div>
            <div className="space-y-2">
              <Label>Observações do treino (opcional)</Label>
              <Input
                placeholder="Ex: Treino rendeu muito bem!"
                value={observacoes}
                onChange={(e) => setObservacoes(e.target.value)}
              />
            </div>
          </div>

          <Button
            size="lg"
            className="w-full"
            onClick={handleFinishWorkout}
            disabled={saving}
          >
            <CheckCircle2 className="h-5 w-5" />
            {saving ? 'Salvando treino...' : 'Finalizar e Salvar Treino'}
          </Button>
        </CardContent>
      </Card>

      {/* Modal de Substituição Dinâmica com Gemini */}
      {subTargetIdx !== null && exercises[subTargetIdx] && (
        <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/80 backdrop-blur-sm p-0 sm:p-4">
          <div className="w-full max-w-2xl max-h-[92vh] overflow-y-auto rounded-t-3xl sm:rounded-2xl border border-slate-800 bg-slate-900 p-5 sm:p-6 space-y-4 shadow-2xl">
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="text-xs font-bold uppercase tracking-wider text-amber-400 flex items-center gap-1">
                  <Sparkles className="h-3.5 w-3.5" /> Substituição Inteligente Gemini
                </p>
                <h2 className="text-lg font-extrabold text-white mt-0.5">
                  Substituir: {exercises[subTargetIdx].nome}
                </h2>
                <p className="text-xs text-slate-400">
                  Grupo muscular: {exercises[subTargetIdx].grupo_muscular}
                </p>
              </div>
              <button
                onClick={() => setSubTargetIdx(null)}
                className="rounded-lg p-2 text-slate-400 hover:bg-slate-800 hover:text-white cursor-pointer"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {subError && <Alert variant="destructive">{subError}</Alert>}

            {!subOptions && (
              <div className="space-y-3">
                <div className="space-y-1.5">
                  <Label>Motivo ou restrição momentânea</Label>
                  <Input
                    value={subMotivo}
                    onChange={(e) => setSubMotivo(e.target.value)}
                    placeholder="Ex: Aparelho em uso na academia"
                  />
                </div>
                <Button
                  variant="ai"
                  className="w-full"
                  onClick={handleFetchSubstitutions}
                  disabled={subLoading}
                >
                  {subLoading ? (
                    <>
                      <Loader2 className="h-4 w-4 animate-spin" />
                      Consultando Gemini por alternativas...
                    </>
                  ) : (
                    <>
                      <Sparkles className="h-4 w-4" />
                      Buscar 3 Alternativas Agora
                    </>
                  )}
                </Button>
              </div>
            )}

            {subOptions && (
              <div className="space-y-3">
                <label className="flex items-center gap-2 text-xs text-slate-300 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={alsoUpdateFicha}
                    onChange={(e) => setAlsoUpdateFicha(e.target.checked)}
                    className="rounded border-slate-700 accent-emerald-500"
                  />
                  Atualizar também a ficha permanente (além do treino de hoje)
                </label>

                <div className="space-y-3">
                  {subOptions.map((opt, oIdx) => (
                    <div
                      key={oIdx}
                      className="rounded-xl border border-slate-800 bg-slate-950/80 p-4 space-y-2"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <h3 className="text-sm font-bold text-white">{opt.nome}</h3>
                          <p className="text-xs text-emerald-400 font-medium">
                            Equipamento: {opt.aparelho} • {opt.series}x {opt.repeticoes}
                          </p>
                        </div>
                        <Button size="sm" onClick={() => applySubstitution(opt)}>
                          Usar esta opção
                        </Button>
                      </div>
                      <p className="text-xs text-slate-300">{opt.motivo_equivalencia}</p>
                      <p className="text-xs text-slate-400 italic">Dica: {opt.dica_execucao}</p>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  )
}
