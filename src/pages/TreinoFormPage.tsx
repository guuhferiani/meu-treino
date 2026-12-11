import { useEffect, useState, type FormEvent } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { ArrowLeft, Plus, Save, Trash2 } from 'lucide-react'
import { neon } from '@/lib/neon'
import { useAuth } from '@/contexts/AuthContext'
import type { Exercicio, Treino } from '@/types/database'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input, Label } from '@/components/ui/input'
import { Alert } from '@/components/ui/alert'

const GRUPOS_MUSCULARES = [
  'Peito',
  'Costas',
  'Ombros',
  'Bíceps',
  'Tríceps',
  'Quadríceps',
  'Posterior',
  'Glúteos',
  'Panturrilha',
  'Abdômen',
  'Cardio',
]

function createEmptyExercise(): Exercicio {
  return {
    id: crypto.randomUUID(),
    nome: '',
    aparelho: '',
    grupo_muscular: 'Peito',
    series: 3,
    repeticoes: '10-12',
    carga_kg: null,
    descanso_seg: 60,
    observacoes: '',
  }
}

export function TreinoFormPage() {
  const { id } = useParams()
  const isEdit = Boolean(id)
  const { user } = useAuth()
  const navigate = useNavigate()

  const [nome, setNome] = useState('')
  const [focoMuscular, setFocoMuscular] = useState('')
  const [diaSemana, setDiaSemana] = useState('')
  const [ordem, setOrdem] = useState(1)
  const [ativo, setAtivo] = useState(true)
  const [exercicios, setExercicios] = useState<Exercicio[]>([createEmptyExercise()])
  const [loading, setLoading] = useState(isEdit)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    if (!isEdit || !id || !user) return
    async function loadTreino() {
      setLoading(true)
      const { data, error: fetchError } = await neon
        .from('treinos')
        .select('*')
        .eq('id', id!)
        .eq('usuario_id', user!.id)
        .maybeSingle()

      if (fetchError || !data) {
        setError('Treino não encontrado.')
        setLoading(false)
        return
      }
      const t = data as Treino
      setNome(t.nome)
      setFocoMuscular(t.foco_muscular || '')
      setDiaSemana(t.dia_semana || '')
      setOrdem(t.ordem || 1)
      setAtivo(t.ativo)
      setExercicios(
        Array.isArray(t.exercicios) && t.exercicios.length > 0
          ? t.exercicios
          : [createEmptyExercise()],
      )
      setLoading(false)
    }
    loadTreino()
  }, [id, isEdit, user])

  function updateExercise(index: number, patch: Partial<Exercicio>) {
    setExercicios((prev) => prev.map((ex, i) => (i === index ? { ...ex, ...patch } : ex)))
  }

  async function handleSubmit(e: FormEvent) {
    e.preventDefault()
    if (!user) return
    setError(null)

    if (!nome.trim()) {
      setError('O nome do treino é obrigatório.')
      return
    }

    const validExercises = exercicios.filter((ex) => ex.nome.trim().length > 0)
    if (validExercises.length === 0) {
      setError('Adicione pelo menos um exercício com nome.')
      return
    }

    setSaving(true)
    const payload = {
      usuario_id: user.id,
      nome: nome.trim(),
      foco_muscular: focoMuscular.trim() || null,
      dia_semana: diaSemana.trim() || null,
      ordem: Number(ordem) || 1,
      ativo,
      exercicios: validExercises,
    }

    const { error: saveError } = isEdit
      ? await neon.from('treinos').update(payload).eq('id', id!)
      : await neon.from('treinos').insert({ ...payload, gerado_por_ia: false })

    setSaving(false)
    if (saveError) {
      setError('Não foi possível salvar o treino.')
      return
    }
    navigate('/treinos')
  }

  if (loading) {
    return <p className="text-sm text-slate-400">Carregando ficha...</p>
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-3">
        <Button variant="ghost" size="icon" onClick={() => navigate('/treinos')}>
          <ArrowLeft className="h-5 w-5" />
        </Button>
        <div>
          <h1 className="text-2xl font-extrabold text-white">
            {isEdit ? 'Editar Treino' : 'Novo Treino'}
          </h1>
          <p className="text-sm text-slate-400">Configure a ficha e seus exercícios</p>
        </div>
      </div>

      {error && <Alert variant="destructive">{error}</Alert>}

      <form onSubmit={handleSubmit} className="space-y-6">
        <Card>
          <CardHeader>
            <CardTitle>Dados da Ficha</CardTitle>
          </CardHeader>
          <CardContent className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-2">
              <Label>Nome do treino *</Label>
              <Input
                required
                placeholder="Ex: Treino A — Superior"
                value={nome}
                onChange={(e) => setNome(e.target.value)}
              />
            </div>
            <div className="space-y-2">
              <Label>Foco muscular</Label>
              <Input
                placeholder="Ex: Peito, Ombros e Tríceps"
                value={focoMuscular}
                onChange={(e) => setFocoMuscular(e.target.value)}
              />
            </div>
            <div className="space-y-2">
              <Label>Dia da semana sugerido</Label>
              <Input
                placeholder="Ex: Segunda-feira ou Livre"
                value={diaSemana}
                onChange={(e) => setDiaSemana(e.target.value)}
              />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-2">
                <Label>Ordem</Label>
                <Input
                  type="number"
                  min={1}
                  value={ordem}
                  onChange={(e) => setOrdem(Number(e.target.value) || 1)}
                />
              </div>
              <div className="space-y-2">
                <Label>Status</Label>
                <button
                  type="button"
                  onClick={() => setAtivo((v) => !v)}
                  className={`h-11 w-full rounded-xl border text-sm font-semibold cursor-pointer transition-colors ${
                    ativo
                      ? 'border-emerald-500/40 bg-emerald-500/15 text-emerald-300'
                      : 'border-slate-700 bg-slate-800 text-slate-400'
                  }`}
                >
                  {ativo ? 'Ativo' : 'Inativo'}
                </button>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between">
            <CardTitle>Exercícios ({exercicios.length})</CardTitle>
            <Button
              type="button"
              variant="secondary"
              size="sm"
              onClick={() => setExercicios((prev) => [...prev, createEmptyExercise()])}
            >
              <Plus className="h-4 w-4" />
              Adicionar
            </Button>
          </CardHeader>
          <CardContent className="space-y-4">
            {exercicios.map((ex, idx) => (
              <div
                key={ex.id}
                className="rounded-xl border border-slate-800 bg-slate-950/60 p-4 space-y-3"
              >
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold uppercase tracking-wider text-emerald-400">
                    Exercício {idx + 1}
                  </span>
                  {exercicios.length > 1 && (
                    <button
                      type="button"
                      onClick={() =>
                        setExercicios((prev) => prev.filter((_, i) => i !== idx))
                      }
                      className="text-rose-400 hover:text-rose-300 p-1 cursor-pointer"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  )}
                </div>

                <div className="grid gap-3 sm:grid-cols-3">
                  <div className="space-y-1.5">
                    <Label>Nome *</Label>
                    <Input
                      required
                      placeholder="Ex: Supino Reto"
                      value={ex.nome}
                      onChange={(e) => updateExercise(idx, { nome: e.target.value })}
                    />
                  </div>
                  <div className="space-y-1.5">
                    <Label>Aparelho / Equipamento</Label>
                    <Input
                      placeholder="Ex: Máquina Articulada"
                      value={ex.aparelho}
                      onChange={(e) => updateExercise(idx, { aparelho: e.target.value })}
                    />
                  </div>
                  <div className="space-y-1.5">
                    <Label>Grupo muscular</Label>
                    <select
                      value={ex.grupo_muscular}
                      onChange={(e) => updateExercise(idx, { grupo_muscular: e.target.value })}
                      className="flex h-11 w-full rounded-xl border border-slate-800 bg-slate-950/70 px-3 text-sm text-slate-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500/70"
                    >
                      {GRUPOS_MUSCULARES.map((g) => (
                        <option key={g} value={g}>
                          {g}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                  <div className="space-y-1.5">
                    <Label>Séries</Label>
                    <Input
                      type="number"
                      min={1}
                      value={ex.series}
                      onChange={(e) =>
                        updateExercise(idx, { series: Number(e.target.value) || 3 })
                      }
                    />
                  </div>
                  <div className="space-y-1.5">
                    <Label>Repetições</Label>
                    <Input
                      placeholder="8-12"
                      value={ex.repeticoes}
                      onChange={(e) => updateExercise(idx, { repeticoes: e.target.value })}
                    />
                  </div>
                  <div className="space-y-1.5">
                    <Label>Carga (kg)</Label>
                    <Input
                      type="number"
                      step="0.5"
                      placeholder="0"
                      value={ex.carga_kg ?? ''}
                      onChange={(e) =>
                        updateExercise(idx, {
                          carga_kg: e.target.value ? Number(e.target.value) : null,
                        })
                      }
                    />
                  </div>
                  <div className="space-y-1.5">
                    <Label>Descanso (seg)</Label>
                    <Input
                      type="number"
                      min={10}
                      step={5}
                      value={ex.descanso_seg}
                      onChange={(e) =>
                        updateExercise(idx, { descanso_seg: Number(e.target.value) || 60 })
                      }
                    />
                  </div>
                </div>
              </div>
            ))}
          </CardContent>
        </Card>

        <div className="flex justify-end gap-3">
          <Button type="button" variant="ghost" onClick={() => navigate('/treinos')}>
            Cancelar
          </Button>
          <Button type="submit" disabled={saving}>
            <Save className="h-4 w-4" />
            {saving ? 'Salvando...' : 'Salvar Treino'}
          </Button>
        </div>
      </form>
    </div>
  )
}
