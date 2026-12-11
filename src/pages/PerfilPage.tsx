import { useEffect, useMemo, useState, type FormEvent } from 'react'
import { Plus, RotateCcw, Save, UserCheck } from 'lucide-react'
import { neon } from '@/lib/neon'
import { useAuth } from '@/contexts/AuthContext'
import { resetLoadsForUser } from '@/lib/frequency'
import type { PerfilTreino, Treino } from '@/types/database'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input, Label, Textarea } from '@/components/ui/input'
import { Alert } from '@/components/ui/alert'

const OBJETIVOS = [
  'Hipertrofia',
  'Emagrecimento',
  'Força',
  'Resistência',
  'Condicionamento Geral',
]

const NIVEIS = ['Iniciante', 'Intermediário', 'Avançado']

const LESOES_OPCOES = [
  'Joelho',
  'Lombar',
  'Ombro',
  'Punho/Cotovelo',
  'Pescoço/Cervical',
  'Tornozelo',
]

export function PerfilPage() {
  const { user } = useAuth()
  const [tab, setTab] = useState<'dados' | 'objetivos' | 'restricoes'>('dados')
  const [peso, setPeso] = useState('')
  const [altura, setAltura] = useState('')
  const [objetivo, setObjetivo] = useState('Hipertrofia')
  const [nivel, setNivel] = useState('Intermediário')
  const [diasSemana, setDiasSemana] = useState('4')
  const [duracaoMin, setDuracaoMin] = useState('60')
  const [diasLimiteInatividade, setDiasLimiteInatividade] = useState('14')
  const [equipamentos, setEquipamentos] = useState('Academia completa')
  const [restricoes, setRestricoes] = useState<string[]>([])
  const [novaRestricao, setNovaRestricao] = useState('')
  const [observacoes, setObservacoes] = useState('')
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [feedback, setFeedback] = useState<{ type: 'success' | 'destructive'; text: string } | null>(
    null,
  )

  useEffect(() => {
    if (!user) return
    async function loadPerfil() {
      setLoading(true)
      const { data } = await neon
        .from('perfis_treino')
        .select('*')
        .eq('usuario_id', user!.id)
        .maybeSingle()

      const p = data as PerfilTreino | null
      if (p) {
        setPeso(p.peso_atual != null ? String(p.peso_atual) : '')
        setAltura(p.altura != null ? String(p.altura) : '')
        setObjetivo(p.objetivo || 'Hipertrofia')
        setNivel(p.nivel_experiencia || 'Intermediário')
        setDiasSemana(p.dias_por_semana != null ? String(p.dias_por_semana) : '4')
        setDuracaoMin(p.duracao_media_min != null ? String(p.duracao_media_min) : '60')
        setDiasLimiteInatividade(
          p.dias_limite_inatividade != null ? String(p.dias_limite_inatividade) : '14',
        )
        setEquipamentos(p.equipamentos_disponiveis || 'Academia completa')
        setRestricoes(p.restricoes_lesoes || [])
        setObservacoes(p.observacoes || '')
      }
      setLoading(false)
    }
    loadPerfil()
  }, [user])

  const imc = useMemo(() => {
    const p = Number(peso)
    const a = Number(altura) / 100
    if (!p || !a) return '—'
    return (p / (a * a)).toFixed(1)
  }, [peso, altura])

  function toggleRestricao(item: string) {
    if (item === 'Nenhuma') {
      setRestricoes(['Nenhuma'])
      return
    }
    setRestricoes((prev) => {
      const cleaned = prev.filter((x) => x !== 'Nenhuma')
      return cleaned.includes(item) ? cleaned.filter((x) => x !== item) : [...cleaned, item]
    })
  }

  function addCustomRestricao() {
    const val = novaRestricao.trim()
    if (!val) return
    setRestricoes((prev) => {
      const cleaned = prev.filter((x) => x !== 'Nenhuma')
      return cleaned.includes(val) ? cleaned : [...cleaned, val]
    })
    setNovaRestricao('')
  }

  async function handleSave(e: FormEvent) {
    e.preventDefault()
    if (!user) return
    setSaving(true)
    setFeedback(null)

    const { error } = await neon.from('perfis_treino').upsert(
      {
        usuario_id: user.id,
        peso_atual: peso ? Number(peso) : null,
        altura: altura ? Number(altura) : null,
        objetivo,
        nivel_experiencia: nivel,
        dias_por_semana: Number(diasSemana) || 4,
        duracao_media_min: Number(duracaoMin) || 60,
        dias_limite_inatividade: Number(diasLimiteInatividade) || 14,
        equipamentos_disponiveis: equipamentos.trim() || 'Academia completa',
        restricoes_lesoes: restricoes,
        observacoes: observacoes.trim() || null,
        updated_at: new Date().toISOString(),
      },
      { onConflict: 'usuario_id' },
    )

    setSaving(false)
    if (error) {
      setFeedback({ type: 'destructive', text: 'Não foi possível salvar seu perfil.' })
      return
    }
    setFeedback({
      type: 'success',
      text: 'Perfil atualizado! A IA do Gemini já usará essas informações.',
    })
  }

  async function handleManualResetLoads() {
    if (!user) return
    if (
      !window.confirm(
        'Deseja zerar todas as cargas salvas nas suas fichas agora para recomeçar leve?',
      )
    ) {
      return
    }
    const { data } = await neon
      .from('treinos')
      .select('*')
      .eq('usuario_id', user.id)
    await resetLoadsForUser(user.id, (data as Treino[]) || [])
    setFeedback({
      type: 'success',
      text: 'Todas as cargas das suas fichas foram zeradas para um retorno seguro.',
    })
  }

  if (loading) {
    return <p className="text-sm text-slate-400">Carregando perfil...</p>
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl sm:text-3xl font-extrabold text-white">Meu Perfil de Treino</h1>
        <p className="text-sm text-slate-400">
          Esses dados alimentam o Gemini para gerar treinos e substituições seguras
        </p>
      </div>

      {feedback && <Alert variant={feedback.type}>{feedback.text}</Alert>}

      {/* Tabs */}
      <div className="flex gap-2 overflow-x-auto pb-1">
        {[
          { key: 'dados', label: 'Dados & Medidas' },
          { key: 'objetivos', label: 'Objetivos & Rotina' },
          { key: 'restricoes', label: 'Restrições & Lesões' },
        ].map((item) => (
          <button
            key={item.key}
            type="button"
            onClick={() => setTab(item.key as typeof tab)}
            className={`shrink-0 rounded-xl px-4 py-2 text-xs font-bold transition-colors cursor-pointer ${
              tab === item.key
                ? 'bg-emerald-500 text-slate-950'
                : 'bg-slate-800 text-slate-300 hover:bg-slate-700'
            }`}
          >
            {item.label}
          </button>
        ))}
      </div>

      <form onSubmit={handleSave} className="space-y-6">
        {tab === 'dados' && (
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <UserCheck className="h-5 w-5 text-emerald-400" />
                Dados Pessoais e Medidas
              </CardTitle>
              <CardDescription>{user?.email}</CardDescription>
            </CardHeader>
            <CardContent className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-2 sm:col-span-2">
                <Label>Nome</Label>
                <Input disabled value={user?.nome || ''} />
              </div>
              <div className="space-y-2">
                <Label>Peso atual (kg)</Label>
                <Input
                  type="number"
                  step="0.1"
                  placeholder="Ex: 78.5"
                  value={peso}
                  onChange={(e) => setPeso(e.target.value)}
                />
              </div>
              <div className="space-y-2">
                <Label>Altura (cm)</Label>
                <Input
                  type="number"
                  placeholder="Ex: 175"
                  value={altura}
                  onChange={(e) => setAltura(e.target.value)}
                />
              </div>
              <div className="space-y-2">
                <Label>IMC (automático)</Label>
                <Input disabled value={imc} />
              </div>
            </CardContent>
          </Card>
        )}

        {tab === 'objetivos' && (
          <Card>
            <CardHeader>
              <CardTitle>Objetivos e Rotina Semanal</CardTitle>
            </CardHeader>
            <CardContent className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-2">
                <Label>Objetivo principal</Label>
                <select
                  value={objetivo}
                  onChange={(e) => setObjetivo(e.target.value)}
                  className="flex h-11 w-full rounded-xl border border-slate-800 bg-slate-950/70 px-3 text-sm text-slate-100"
                >
                  {OBJETIVOS.map((o) => (
                    <option key={o} value={o}>
                      {o}
                    </option>
                  ))}
                </select>
              </div>
              <div className="space-y-2">
                <Label>Nível de experiência</Label>
                <select
                  value={nivel}
                  onChange={(e) => setNivel(e.target.value)}
                  className="flex h-11 w-full rounded-xl border border-slate-800 bg-slate-950/70 px-3 text-sm text-slate-100"
                >
                  {NIVEIS.map((n) => (
                    <option key={n} value={n}>
                      {n}
                    </option>
                  ))}
                </select>
              </div>
              <div className="space-y-2">
                <Label>Dias disponíveis por semana</Label>
                <Input
                  type="number"
                  min={1}
                  max={7}
                  value={diasSemana}
                  onChange={(e) => setDiasSemana(e.target.value)}
                />
              </div>
              <div className="space-y-2">
                <Label>Tempo médio por treino (min)</Label>
                <Input
                  type="number"
                  min={20}
                  max={180}
                  value={duracaoMin}
                  onChange={(e) => setDuracaoMin(e.target.value)}
                />
              </div>
              <div className="space-y-2 sm:col-span-2">
                <Label>Equipamentos disponíveis</Label>
                <Input
                  placeholder="Ex: Academia completa"
                  value={equipamentos}
                  onChange={(e) => setEquipamentos(e.target.value)}
                />
              </div>
              <div className="space-y-2 sm:col-span-2 pt-2 border-t border-slate-800">
                <Label>Limite de dias sem treinar para zerar cargas (proteção contra lesões)</Label>
                <div className="flex flex-col sm:flex-row gap-3">
                  <Input
                    type="number"
                    min={3}
                    max={90}
                    value={diasLimiteInatividade}
                    onChange={(e) => setDiasLimiteInatividade(e.target.value)}
                  />
                  <Button
                    type="button"
                    variant="outline"
                    className="shrink-0 border-amber-500/40 text-amber-300 hover:bg-amber-500/10"
                    onClick={handleManualResetLoads}
                  >
                    <RotateCcw className="h-4 w-4" />
                    Zerar cargas agora
                  </Button>
                </div>
                <p className="text-xs text-slate-400">
                  Se você ficar esse número de dias ou mais sem registrar treino, suas cargas são
                  zeradas automaticamente ao abrir o app.
                </p>
              </div>
            </CardContent>
          </Card>
        )}

        {tab === 'restricoes' && (
          <Card>
            <CardHeader>
              <CardTitle>Lesões e Limitações Físicas</CardTitle>
              <CardDescription>
                A IA evitará exercícios que sobrecarreguem essas regiões
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="flex flex-wrap gap-2">
                {['Nenhuma', ...LESOES_OPCOES].map((item) => {
                  const selected = restricoes.includes(item)
                  return (
                    <button
                      key={item}
                      type="button"
                      onClick={() => toggleRestricao(item)}
                      className={`rounded-full border px-3.5 py-1.5 text-xs font-semibold cursor-pointer transition-colors ${
                        selected
                          ? 'border-emerald-500 bg-emerald-500/20 text-emerald-300'
                          : 'border-slate-700 bg-slate-950 text-slate-400 hover:text-slate-200'
                      }`}
                    >
                      {item}
                    </button>
                  )
                })}
              </div>

              <div className="flex gap-2">
                <Input
                  placeholder="Adicionar outra restrição..."
                  value={novaRestricao}
                  onChange={(e) => setNovaRestricao(e.target.value)}
                />
                <Button type="button" variant="secondary" onClick={addCustomRestricao}>
                  <Plus className="h-4 w-4" />
                </Button>
              </div>

              <div className="space-y-2">
                <Label>Observações gerais para a IA</Label>
                <Textarea
                  placeholder="Ex: Prefiro exercícios com halteres para peito..."
                  value={observacoes}
                  onChange={(e) => setObservacoes(e.target.value)}
                />
              </div>
            </CardContent>
          </Card>
        )}

        <div className="flex justify-end">
          <Button type="submit" disabled={saving}>
            <Save className="h-4 w-4" />
            {saving ? 'Salvando...' : 'Salvar perfil'}
          </Button>
        </div>
      </form>
    </div>
  )
}
