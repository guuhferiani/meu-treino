import { useEffect, useMemo, useState } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import {
  Dumbbell,
  Edit3,
  Loader2,
  Play,
  Plus,
  Search,
  Sparkles,
  Trash2,
  X,
} from 'lucide-react'
import { neon } from '@/lib/neon'
import { useAuth } from '@/contexts/AuthContext'
import type { Exercicio, PerfilTreino, Treino } from '@/types/database'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input, Label, Textarea } from '@/components/ui/input'
import { Badge } from '@/components/ui/badge'
import { Alert } from '@/components/ui/alert'

interface GeneratedTreino {
  nome: string
  foco_muscular: string
  dia_semana: string
  exercicios: Array<{
    nome: string
    aparelho: string
    grupo_muscular: string
    series: number
    repeticoes: string
    descanso_seg: number
    observacoes?: string
  }>
}

export function TreinosPage() {
  const { user } = useAuth()
  const navigate = useNavigate()
  const [searchParams, setSearchParams] = useSearchParams()

  const [treinos, setTreinos] = useState<Treino[]>([])
  const [perfil, setPerfil] = useState<PerfilTreino | null>(null)
  const [search, setSearch] = useState('')
  const [loading, setLoading] = useState(true)
  const [feedback, setFeedback] = useState<{ type: 'success' | 'destructive'; text: string } | null>(
    null,
  )

  // AI Generator modal state
  const [iaOpen, setIaOpen] = useState(searchParams.get('ia') === '1')
  const [iaDivisoes, setIaDivisoes] = useState(3)
  const [iaFoco, setIaFoco] = useState('')
  const [iaGenerating, setIaGenerating] = useState(false)
  const [iaStepText, setIaStepText] = useState('Analisando seu perfil...')
  const [iaError, setIaError] = useState<string | null>(null)
  const [generatedList, setGeneratedList] = useState<GeneratedTreino[] | null>(null)
  const [activeTabIdx, setActiveTabIdx] = useState(0)
  const [savingIa, setSavingIa] = useState(false)

  async function loadData() {
    if (!user) return
    setLoading(true)
    const [treinosRes, perfilRes] = await Promise.all([
      neon
        .from('treinos')
        .select('*')
        .eq('usuario_id', user.id)
        .order('ordem', { ascending: true })
        .order('created_at', { ascending: false }),
      neon.from('perfis_treino').select('*').eq('usuario_id', user.id).maybeSingle(),
    ])
    setTreinos((treinosRes.data as Treino[]) || [])
    const p = (perfilRes.data as PerfilTreino) || null
    setPerfil(p)
    if (p?.dias_por_semana) {
      setIaDivisoes(p.dias_por_semana)
    }
    setLoading(false)
  }

  useEffect(() => {
    loadData()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user])

  useEffect(() => {
    if (searchParams.get('ia') === '1') {
      setIaOpen(true)
    }
  }, [searchParams])

  function closeIaModal() {
    setIaOpen(false)
    setIaError(null)
    setGeneratedList(null)
    if (searchParams.has('ia')) {
      searchParams.delete('ia')
      setSearchParams(searchParams, { replace: true })
    }
  }

  const filteredTreinos = useMemo(() => {
    const q = search.trim().toLowerCase()
    if (!q) return treinos
    return treinos.filter(
      (t) =>
        t.nome.toLowerCase().includes(q) ||
        (t.foco_muscular || '').toLowerCase().includes(q),
    )
  }, [treinos, search])

  async function handleDelete(id: string, nome: string) {
    if (!window.confirm(`Deseja excluir o treino "${nome}"?`)) return
    const { error } = await neon.from('treinos').delete().eq('id', id)
    if (error) {
      setFeedback({ type: 'destructive', text: 'Não foi possível excluir o treino.' })
      return
    }
    setTreinos((prev) => prev.filter((t) => t.id !== id))
    setFeedback({ type: 'success', text: `Treino "${nome}" excluído.` })
  }

  async function handleGenerateWithAI() {
    setIaError(null)
    setIaGenerating(true)
    setIaStepText('Analisando seu perfil de treino...')

    const timer = window.setTimeout(() => {
      setIaStepText('Gemini montando divisão e escolhendo aparelhos...')
    }, 1500)

    try {
      const response = await fetch('/api/gerar-treino', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          objetivo: perfil?.objetivo || 'Hipertrofia',
          nivel_experiencia: perfil?.nivel_experiencia || 'Intermediário',
          dias_por_semana: perfil?.dias_por_semana || iaDivisoes,
          duracao_media_min: perfil?.duracao_media_min || 60,
          restricoes_lesoes: perfil?.restricoes_lesoes || [],
          equipamentos_disponiveis: perfil?.equipamentos_disponiveis || 'Academia completa',
          observacoes: perfil?.observacoes || '',
          foco_desejado: iaFoco.trim() || undefined,
          quantidade_divisoes: iaDivisoes,
        }),
      })

      const data = await response.json()
      if (!response.ok || !Array.isArray(data?.treinos)) {
        throw new Error(data?.error || 'Resposta inválida da IA.')
      }
      setGeneratedList(data.treinos)
      setActiveTabIdx(0)
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Erro ao gerar treinos com IA.'
      setIaError(
        `Não foi possível gerar os treinos com IA no momento (${msg}). Você pode tentar novamente ou criar um treino manual.`,
      )
    } finally {
      window.clearTimeout(timer)
      setIaGenerating(false)
    }
  }

  function updateGeneratedExercise(
    treinoIdx: number,
    exIdx: number,
    field: keyof GeneratedTreino['exercicios'][number],
    value: string | number,
  ) {
    setGeneratedList((prev) => {
      if (!prev) return prev
      return prev.map((t, ti) => {
        if (ti !== treinoIdx) return t
        return {
          ...t,
          exercicios: t.exercicios.map((ex, ei) =>
            ei === exIdx ? { ...ex, [field]: value } : ex,
          ),
        }
      })
    })
  }

  async function handleSaveGenerated() {
    if (!user || !generatedList || generatedList.length === 0) return
    setSavingIa(true)
    setIaError(null)
    try {
      const startOrder = treinos.length + 1
      const rows = generatedList.map((t, idx) => ({
        usuario_id: user.id,
        nome: t.nome,
        foco_muscular: t.foco_muscular,
        dia_semana: t.dia_semana,
        ordem: startOrder + idx,
        ativo: true,
        gerado_por_ia: true,
        exercicios: t.exercicios.map(
          (ex): Exercicio => ({
            id: crypto.randomUUID(),
            nome: ex.nome,
            aparelho: ex.aparelho,
            grupo_muscular: ex.grupo_muscular,
            series: Number(ex.series) || 3,
            repeticoes: String(ex.repeticoes || '10-12'),
            carga_kg: null,
            descanso_seg: Number(ex.descanso_seg) || 60,
            observacoes: ex.observacoes || null,
          }),
        ),
      }))

      const { error } = await neon.from('treinos').insert(rows)
      if (error) throw error

      await loadData()
      closeIaModal()
      setFeedback({
        type: 'success',
        text: `${rows.length} treino(s) gerado(s) pela IA salvo(s) na sua lista!`,
      })
    } catch {
      setIaError('Erro ao salvar os treinos gerados no banco de dados.')
    } finally {
      setSavingIa(false)
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-white">
            Meus Treinos
          </h1>
          <p className="text-sm text-slate-400">
            Gerencie suas fichas ou gere novas opções com o Gemini
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button variant="ai" onClick={() => setIaOpen(true)}>
            <Sparkles className="h-4 w-4" />
            Gerar Treino com IA
          </Button>
          <Button variant="secondary" onClick={() => navigate('/treinos/novo')}>
            <Plus className="h-4 w-4" />
            Novo Treino Manual
          </Button>
        </div>
      </div>

      {feedback && <Alert variant={feedback.type}>{feedback.text}</Alert>}

      <div className="relative">
        <Search className="absolute left-3.5 top-3.5 h-4 w-4 text-slate-500" />
        <Input
          placeholder="Buscar por nome do treino ou grupo muscular..."
          className="pl-10"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
      </div>

      {loading ? (
        <p className="text-sm text-slate-400">Carregando treinos...</p>
      ) : filteredTreinos.length === 0 ? (
        <Card>
          <CardContent className="py-12 text-center space-y-3">
            <Dumbbell className="mx-auto h-10 w-10 text-slate-600" />
            <p className="text-slate-300 font-semibold">Nenhum treino cadastrado ainda</p>
            <p className="text-sm text-slate-400">
              Clique em &ldquo;Gerar Treino com IA&rdquo; para criar sua rotina em segundos.
            </p>
          </CardContent>
        </Card>
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          {filteredTreinos.map((treino) => (
            <Card key={treino.id} className="flex flex-col justify-between">
              <CardHeader>
                <div className="flex items-start justify-between gap-2">
                  <div className="space-y-1">
                    <CardTitle>{treino.nome}</CardTitle>
                    <CardDescription>
                      {treino.foco_muscular || 'Foco não informado'}
                    </CardDescription>
                  </div>
                  <div className="flex items-center gap-1.5">
                    {treino.gerado_por_ia && <Badge variant="cyan">IA</Badge>}
                    {!treino.ativo && <Badge>Inativo</Badge>}
                  </div>
                </div>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="flex items-center gap-3 text-xs text-slate-400">
                  <span>{treino.exercicios?.length || 0} exercícios</span>
                  {treino.dia_semana && <span>• {treino.dia_semana}</span>}
                </div>

                <div className="flex items-center gap-2 pt-1">
                  <Button
                    className="flex-1"
                    onClick={() => navigate(`/treinos/${treino.id}/executar`)}
                  >
                    <Play className="h-4 w-4 fill-current" />
                    Iniciar Treino
                  </Button>
                  <Button
                    variant="secondary"
                    size="icon"
                    aria-label="Editar treino"
                    onClick={() => navigate(`/treinos/${treino.id}/editar`)}
                  >
                    <Edit3 className="h-4 w-4" />
                  </Button>
                  <Button
                    variant="destructive"
                    size="icon"
                    aria-label="Excluir treino"
                    onClick={() => handleDelete(treino.id, treino.nome)}
                  >
                    <Trash2 className="h-4 w-4" />
                  </Button>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      {/* Modal Gerador de Treinos com Gemini */}
      {iaOpen && (
        <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/75 backdrop-blur-sm p-0 sm:p-4">
          <div className="w-full max-w-3xl max-h-[92vh] overflow-y-auto rounded-t-3xl sm:rounded-2xl border border-slate-800 bg-slate-900 p-5 sm:p-6 space-y-5 shadow-2xl">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <div className="rounded-xl bg-emerald-500/15 p-2 text-emerald-400">
                  <Sparkles className="h-5 w-5" />
                </div>
                <div>
                  <h2 className="text-lg font-extrabold text-white">Gerar Treinos com Gemini</h2>
                  <p className="text-xs text-slate-400">
                    Personalizado com base no seu perfil e restrições
                  </p>
                </div>
              </div>
              <button
                onClick={closeIaModal}
                className="rounded-lg p-2 text-slate-400 hover:bg-slate-800 hover:text-white cursor-pointer"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {iaError && (
              <Alert variant="destructive">
                <div className="space-y-2">
                  <p>{iaError}</p>
                  <div className="flex gap-2">
                    <Button size="sm" variant="secondary" onClick={handleGenerateWithAI}>
                      Tentar novamente
                    </Button>
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => {
                        closeIaModal()
                        navigate('/treinos/novo')
                      }}
                    >
                      Criar Manual
                    </Button>
                  </div>
                </div>
              </Alert>
            )}

            {!generatedList ? (
              <div className="space-y-4">
                <div className="grid gap-4 sm:grid-cols-2">
                  <div className="space-y-2">
                    <Label>Quantidade de fichas (divisão)</Label>
                    <Input
                      type="number"
                      min={1}
                      max={6}
                      value={iaDivisoes}
                      onChange={(e) => setIaDivisoes(Number(e.target.value) || 3)}
                    />
                  </div>
                  <div className="space-y-2">
                    <Label>Objetivo atual (do perfil)</Label>
                    <Input
                      disabled
                      value={perfil?.objetivo || 'Hipertrofia (configure no Perfil)'}
                    />
                  </div>
                </div>

                <div className="space-y-2">
                  <Label>Preferência ou foco extra para este ciclo (opcional)</Label>
                  <Textarea
                    placeholder="Ex: Ênfase em glúteos e posteriores, ou foco em costas e ombros..."
                    value={iaFoco}
                    onChange={(e) => setIaFoco(e.target.value)}
                  />
                </div>

                <div className="flex justify-end gap-2 pt-2">
                  <Button variant="ghost" onClick={closeIaModal}>
                    Cancelar
                  </Button>
                  <Button variant="ai" onClick={handleGenerateWithAI} disabled={iaGenerating}>
                    {iaGenerating ? (
                      <>
                        <Loader2 className="h-4 w-4 animate-spin" />
                        {iaStepText}
                      </>
                    ) : (
                      <>
                        <Sparkles className="h-4 w-4" />
                        Gerar com Gemini
                      </>
                    )}
                  </Button>
                </div>
              </div>
            ) : (
              <div className="space-y-4">
                {/* Tabs */}
                <div className="flex gap-2 overflow-x-auto pb-1">
                  {generatedList.map((t, idx) => (
                    <button
                      key={idx}
                      onClick={() => setActiveTabIdx(idx)}
                      className={`shrink-0 rounded-xl px-4 py-2 text-xs font-bold transition-colors cursor-pointer ${
                        activeTabIdx === idx
                          ? 'bg-emerald-500 text-slate-950'
                          : 'bg-slate-800 text-slate-300 hover:bg-slate-700'
                      }`}
                    >
                      {t.nome}
                    </button>
                  ))}
                </div>

                {/* Active Generated Treino Editor */}
                {generatedList[activeTabIdx] && (
                  <div className="space-y-3">
                    <p className="text-xs text-emerald-400 font-semibold">
                      Foco: {generatedList[activeTabIdx].foco_muscular} •{' '}
                      {generatedList[activeTabIdx].dia_semana}
                    </p>
                    <div className="space-y-2.5 max-h-[45vh] overflow-y-auto pr-1">
                      {generatedList[activeTabIdx].exercicios.map((ex, exIdx) => (
                        <div
                          key={exIdx}
                          className="rounded-xl border border-slate-800 bg-slate-950/70 p-3 space-y-2"
                        >
                          <div className="grid gap-2 sm:grid-cols-2">
                            <Input
                              value={ex.nome}
                              onChange={(e) =>
                                updateGeneratedExercise(activeTabIdx, exIdx, 'nome', e.target.value)
                              }
                              placeholder="Exercício"
                            />
                            <Input
                              value={ex.aparelho}
                              onChange={(e) =>
                                updateGeneratedExercise(
                                  activeTabIdx,
                                  exIdx,
                                  'aparelho',
                                  e.target.value,
                                )
                              }
                              placeholder="Aparelho"
                            />
                          </div>
                          <div className="grid grid-cols-3 gap-2">
                            <Input
                              type="number"
                              value={ex.series}
                              onChange={(e) =>
                                updateGeneratedExercise(
                                  activeTabIdx,
                                  exIdx,
                                  'series',
                                  Number(e.target.value),
                                )
                              }
                              placeholder="Séries"
                            />
                            <Input
                              value={ex.repeticoes}
                              onChange={(e) =>
                                updateGeneratedExercise(
                                  activeTabIdx,
                                  exIdx,
                                  'repeticoes',
                                  e.target.value,
                                )
                              }
                              placeholder="Reps"
                            />
                            <Input
                              type="number"
                              value={ex.descanso_seg}
                              onChange={(e) =>
                                updateGeneratedExercise(
                                  activeTabIdx,
                                  exIdx,
                                  'descanso_seg',
                                  Number(e.target.value),
                                )
                              }
                              placeholder="Descanso (s)"
                            />
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                <div className="flex flex-wrap justify-between gap-2 pt-2 border-t border-slate-800">
                  <Button variant="outline" onClick={() => setGeneratedList(null)}>
                    Gerar Novamente
                  </Button>
                  <Button onClick={handleSaveGenerated} disabled={savingIa}>
                    {savingIa ? 'Salvando...' : 'Salvar Treinos na Minha Lista'}
                  </Button>
                </div>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  )
}
