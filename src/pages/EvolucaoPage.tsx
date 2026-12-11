import { useEffect, useState, type FormEvent } from 'react'
import {
  CartesianGrid,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'
import { ChevronDown, ChevronUp, Plus, TrendingUp, X } from 'lucide-react'
import { neon } from '@/lib/neon'
import { useAuth } from '@/contexts/AuthContext'
import { formatDateBR, getTodayISO } from '@/lib/utils'
import type { EvolucaoFisica, SessaoTreino } from '@/types/database'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input, Label } from '@/components/ui/input'
import { Badge } from '@/components/ui/badge'

export function EvolucaoPage() {
  const { user } = useAuth()
  const [registros, setRegistros] = useState<EvolucaoFisica[]>([])
  const [sessoes, setSessoes] = useState<SessaoTreino[]>([])
  const [loading, setLoading] = useState(true)
  const [expandedSessao, setExpandedSessao] = useState<string | null>(null)

  // New weight modal
  const [modalOpen, setModalOpen] = useState(false)
  const [dataReg, setDataReg] = useState(getTodayISO())
  const [peso, setPeso] = useState('')
  const [gordura, setGordura] = useState('')
  const [obs, setObs] = useState('')
  const [saving, setSaving] = useState(false)

  async function loadAll() {
    if (!user) return
    setLoading(true)
    const [regRes, sesRes] = await Promise.all([
      neon
        .from('evolucao_fisica')
        .select('*')
        .eq('usuario_id', user.id)
        .order('data_registro', { ascending: false }),
      neon
        .from('sessoes_treino')
        .select('*')
        .eq('usuario_id', user.id)
        .order('data_treino', { ascending: false })
        .order('created_at', { ascending: false }),
    ])
    setRegistros((regRes.data as EvolucaoFisica[]) || [])
    setSessoes((sesRes.data as SessaoTreino[]) || [])
    setLoading(false)
  }

  useEffect(() => {
    loadAll()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user])

  async function handleSaveRegistro(e: FormEvent) {
    e.preventDefault()
    if (!user) return
    setSaving(true)
    await neon.from('evolucao_fisica').insert({
      usuario_id: user.id,
      data_registro: dataReg,
      peso: peso ? Number(peso) : null,
      percentual_gordura: gordura ? Number(gordura) : null,
      observacoes: obs.trim() || null,
    })
    setSaving(false)
    setModalOpen(false)
    setPeso('')
    setGordura('')
    setObs('')
    loadAll()
  }

  const chartData = [...registros]
    .filter((r) => r.peso != null)
    .reverse()
    .map((r) => ({
      data: formatDateBR(r.data_registro),
      peso: Number(r.peso),
    }))

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-white">
            Evolução & Histórico
          </h1>
          <p className="text-sm text-slate-400">
            Acompanhe seu peso, cargas e substituições realizadas
          </p>
        </div>
        <Button onClick={() => setModalOpen(true)}>
          <Plus className="h-4 w-4" />
          Novo Registro
        </Button>
      </div>

      {/* Gráfico de Evolução */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <TrendingUp className="h-5 w-5 text-emerald-400" />
            Evolução de Peso (kg)
          </CardTitle>
        </CardHeader>
        <CardContent>
          {loading ? (
            <p className="text-sm text-slate-400">Carregando gráfico...</p>
          ) : chartData.length === 0 ? (
            <div className="rounded-xl border border-dashed border-slate-800 p-8 text-center text-sm text-slate-400">
              Nenhum registro de evolução ainda
            </div>
          ) : (
            <div className="h-64 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={chartData}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" />
                  <XAxis dataKey="data" stroke="#94a3b8" fontSize={12} />
                  <YAxis stroke="#94a3b8" fontSize={12} domain={['auto', 'auto']} />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: '#0f172a',
                      borderColor: '#334155',
                      borderRadius: '12px',
                    }}
                  />
                  <Line
                    type="monotone"
                    dataKey="peso"
                    stroke="#10b981"
                    strokeWidth={3}
                    dot={{ r: 4, fill: '#10b981' }}
                  />
                </LineChart>
              </ResponsiveContainer>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Histórico de Treinos */}
      <Card>
        <CardHeader>
          <CardTitle>Histórico de Treinos Realizados</CardTitle>
          <CardDescription>Toque em um treino para ver cargas e substituições</CardDescription>
        </CardHeader>
        <CardContent className="space-y-3">
          {sessoes.length === 0 ? (
            <p className="text-sm text-slate-400">Nenhum treino realizado ainda.</p>
          ) : (
            sessoes.map((s) => {
              const isOpen = expandedSessao === s.id
              return (
                <div
                  key={s.id}
                  className="rounded-xl border border-slate-800 bg-slate-950/60 overflow-hidden"
                >
                  <button
                    type="button"
                    onClick={() => setExpandedSessao(isOpen ? null : s.id)}
                    className="flex w-full items-center justify-between p-4 text-left cursor-pointer hover:bg-slate-900/60"
                  >
                    <div>
                      <p className="text-sm font-bold text-white">{s.nome_treino}</p>
                      <p className="text-xs text-slate-400">
                        {formatDateBR(s.data_treino)}
                        {s.duracao_minutos ? ` • ${s.duracao_minutos} min` : ''}
                        {s.percepcao_esforco ? ` • RPE ${s.percepcao_esforco}/10` : ''}
                      </p>
                    </div>
                    <div className="flex items-center gap-2">
                      {s.detalhes?.substituicoes && s.detalhes.substituicoes.length > 0 && (
                        <Badge variant="amber">
                          {s.detalhes.substituicoes.length} substituição(ões)
                        </Badge>
                      )}
                      {isOpen ? (
                        <ChevronUp className="h-4 w-4 text-slate-400" />
                      ) : (
                        <ChevronDown className="h-4 w-4 text-slate-400" />
                      )}
                    </div>
                  </button>

                  {isOpen && (
                    <div className="border-t border-slate-800 p-4 space-y-3 text-xs">
                      {s.detalhes?.exercicios?.map((ex, idx) => (
                        <div key={idx} className="flex items-center justify-between text-slate-300">
                          <span>
                            {ex.nome}{' '}
                            {ex.substituido && ex.exercicio_original && (
                              <span className="text-amber-400">
                                (substituiu {ex.exercicio_original})
                              </span>
                            )}
                          </span>
                          <span className="font-semibold text-emerald-400">
                            {ex.series_concluidas}/{ex.series_planejadas}x {ex.repeticoes}
                            {ex.carga_kg != null ? ` • ${ex.carga_kg}kg` : ''}
                          </span>
                        </div>
                      ))}
                      {s.observacoes && (
                        <p className="text-slate-400 italic pt-1">Obs: {s.observacoes}</p>
                      )}
                    </div>
                  )}
                </div>
              )
            })
          )}
        </CardContent>
      </Card>

      {/* Modal Novo Registro */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 backdrop-blur-sm p-4">
          <div className="w-full max-w-md rounded-2xl border border-slate-800 bg-slate-900 p-6 space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-extrabold text-white">Novo Registro Físico</h2>
              <button
                onClick={() => setModalOpen(false)}
                className="text-slate-400 hover:text-white cursor-pointer"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <form onSubmit={handleSaveRegistro} className="space-y-4">
              <div className="space-y-1.5">
                <Label>Data</Label>
                <Input
                  type="date"
                  required
                  value={dataReg}
                  onChange={(e) => setDataReg(e.target.value)}
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1.5">
                  <Label>Peso (kg)</Label>
                  <Input
                    type="number"
                    step="0.1"
                    required
                    value={peso}
                    onChange={(e) => setPeso(e.target.value)}
                  />
                </div>
                <div className="space-y-1.5">
                  <Label>% Gordura (opcional)</Label>
                  <Input
                    type="number"
                    step="0.1"
                    value={gordura}
                    onChange={(e) => setGordura(e.target.value)}
                  />
                </div>
              </div>
              <div className="space-y-1.5">
                <Label>Observações</Label>
                <Input
                  placeholder="Ex: Em jejum"
                  value={obs}
                  onChange={(e) => setObs(e.target.value)}
                />
              </div>
              <Button type="submit" className="w-full" disabled={saving}>
                {saving ? 'Salvando...' : 'Salvar registro'}
              </Button>
            </form>
          </div>
        </div>
      )}
    </div>
  )
}
