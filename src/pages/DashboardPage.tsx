import { useEffect, useMemo, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { CalendarCheck, Dumbbell, Flame, Play, Plus, ShieldAlert, Sparkles, Clock } from 'lucide-react'
import { neon } from '@/lib/neon'
import { useAuth } from '@/contexts/AuthContext'
import { formatDateBR, getStartOfWeekISO } from '@/lib/utils'
import { evaluateFrequencyAndAutoReset, type FrequencyStatus } from '@/lib/frequency'
import type { PerfilTreino, SessaoTreino, Treino } from '@/types/database'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Alert } from '@/components/ui/alert'

export function DashboardPage() {
  const { user } = useAuth()
  const navigate = useNavigate()
  const [treinos, setTreinos] = useState<Treino[]>([])
  const [sessoes, setSessoes] = useState<SessaoTreino[]>([])
  const [perfil, setPerfil] = useState<PerfilTreino | null>(null)
  const [freq, setFreq] = useState<FrequencyStatus | null>(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    if (!user) return
    let active = true

    async function loadDashboard() {
      setLoading(true)
      const [treinosRes, sessoesRes, perfilRes] = await Promise.all([
        neon
          .from('treinos')
          .select('*')
          .eq('usuario_id', user!.id)
          .eq('ativo', true)
          .order('ordem', { ascending: true }),
        neon
          .from('sessoes_treino')
          .select('*')
          .eq('usuario_id', user!.id)
          .order('data_treino', { ascending: false })
          .order('created_at', { ascending: false })
          .limit(30),
        neon
          .from('perfis_treino')
          .select('*')
          .eq('usuario_id', user!.id)
          .maybeSingle(),
      ])

      if (!active) return
      const loadedTreinos = (treinosRes.data as Treino[]) || []
      const loadedSessoes = (sessoesRes.data as SessaoTreino[]) || []
      const loadedPerfil = (perfilRes.data as PerfilTreino) || null

      const status = await evaluateFrequencyAndAutoReset({
        userId: user!.id,
        treinos: loadedTreinos,
        sessoes: loadedSessoes,
        perfil: loadedPerfil,
      })

      if (!active) return
      setTreinos(loadedTreinos)
      setSessoes(loadedSessoes)
      setPerfil(loadedPerfil)
      setFreq(status)
      setLoading(false)
    }

    loadDashboard()
    return () => {
      active = false
    }
  }, [user])

  const treinosSemana = useMemo(() => {
    const start = getStartOfWeekISO()
    return sessoes.filter((s) => s.data_treino >= start).length
  }, [sessoes])

  const metaSemanal = perfil?.dias_por_semana || 4

  const proximoTreino = useMemo(() => {
    if (treinos.length === 0) return null
    const ultimaSessao = sessoes[0]
    if (!ultimaSessao?.treino_id) return treinos[0]
    const idx = treinos.findIndex((t) => t.id === ultimaSessao.treino_id)
    if (idx === -1) return treinos[0]
    return treinos[(idx + 1) % treinos.length]
  }, [treinos, sessoes])

  const ultimosTreinos = sessoes.slice(0, 3)

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-emerald-400">
            Olá, {user?.nome?.split(' ')[0]}
          </p>
          <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-white">
            Seu Painel de Treinos
          </h1>
        </div>
        <div className="flex items-center gap-2">
          <Button variant="ai" size="sm" onClick={() => navigate('/treinos?ia=1')}>
            <Sparkles className="h-4 w-4" />
            Gerar com IA
          </Button>
          <Button variant="secondary" size="sm" onClick={() => navigate('/treinos/novo')}>
            <Plus className="h-4 w-4" />
            Novo Treino
          </Button>
        </div>
      </div>

      {/* Alerta de Inatividade / Retorno Seguro */}
      {freq?.inativo && (
        <Alert className="border-amber-500/40 bg-amber-500/10 text-amber-200">
          <div className="flex items-start gap-2.5">
            <ShieldAlert className="h-5 w-5 text-amber-400 shrink-0 mt-0.5" />
            <div className="space-y-1">
              <p className="font-bold text-amber-300">
                Retorno Seguro Ativado — {freq.diasSemTreinar} dias sem treinar
              </p>
              <p className="text-xs text-amber-200/90">
                Como você ficou {freq.diasSemTreinar} dias longe da academia (limite configurado:{' '}
                {freq.limiteDias} dias), suas cargas de referência foram zeradas automaticamente
                para evitar lesões. Comece leve e progrida aos poucos!
              </p>
            </div>
          </div>
        </Alert>
      )}

      {/* 3 Main Cards */}
      <div className="grid gap-4 md:grid-cols-3">
        {/* Card 1: Treinos na semana */}
        <Card className="relative overflow-hidden">
          <CardHeader className="pb-3">
            <div className="flex items-center justify-between">
              <CardDescription>Treinos na semana</CardDescription>
              <div className="rounded-xl bg-emerald-500/15 p-2 text-emerald-400">
                <CalendarCheck className="h-5 w-5" />
              </div>
            </div>
            <CardTitle className="text-3xl font-extrabold">
              {loading ? '—' : `${treinosSemana} / ${metaSemanal}`}
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="h-2 w-full rounded-full bg-slate-800 overflow-hidden">
              <div
                className="h-full rounded-full bg-gradient-to-r from-emerald-500 to-cyan-400 transition-all duration-500"
                style={{
                  width: `${Math.min(100, Math.round((treinosSemana / Math.max(1, metaSemanal)) * 100))}%`,
                }}
              />
            </div>
            <p className="mt-2 text-xs text-slate-400">
              {treinosSemana >= metaSemanal
                ? 'Meta semanal atingida!'
                : `Faltam ${Math.max(0, metaSemanal - treinosSemana)} treino(s) para sua meta`}
            </p>
            {freq && (
              <p className="mt-1.5 text-[11px] text-slate-500">
                {freq.diasSemTreinar === null
                  ? 'Nenhum treino nos últimos 30 dias'
                  : freq.diasSemTreinar === 0
                    ? `Treinou hoje • ${freq.treinosUltimos30Dias} treino(s) nos últimos 30d`
                    : `Último treino há ${freq.diasSemTreinar} dia(s) • ${freq.treinosUltimos30Dias} nos últimos 30d`}
              </p>
            )}
          </CardContent>
        </Card>

        {/* Card 2: Próximo treino sugerido */}
        <Card className="md:col-span-2 border-emerald-500/30 bg-gradient-to-br from-slate-900 via-slate-900 to-emerald-950/30">
          <CardHeader className="pb-3">
            <div className="flex items-center justify-between">
              <CardDescription className="flex items-center gap-1.5 text-emerald-400 font-semibold">
                <Flame className="h-4 w-4" />
                Próximo treino sugerido
              </CardDescription>
              {proximoTreino?.gerado_por_ia && <Badge variant="cyan">IA Gemini</Badge>}
            </div>
            <CardTitle className="text-xl sm:text-2xl">
              {loading
                ? 'Carregando...'
                : proximoTreino
                  ? proximoTreino.nome
                  : 'Nenhum treino ativo'}
            </CardTitle>
          </CardHeader>
          <CardContent className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
            {proximoTreino ? (
              <>
                <div className="space-y-1">
                  <p className="text-sm text-slate-300">
                    {proximoTreino.foco_muscular || 'Treino completo'}
                  </p>
                  <p className="text-xs text-slate-400">
                    {proximoTreino.exercicios?.length || 0} exercícios configurados
                  </p>
                </div>
                <Button
                  size="lg"
                  className="w-full sm:w-auto"
                  onClick={() => navigate(`/treinos/${proximoTreino.id}/executar`)}
                >
                  <Play className="h-4 w-4 fill-current" />
                  Iniciar Treino
                </Button>
              </>
            ) : (
              <div className="flex flex-col sm:flex-row sm:items-center justify-between w-full gap-3">
                <p className="text-sm text-slate-400">
                  Crie sua primeira ficha manualmente ou deixe o Gemini montar para você.
                </p>
                <Button variant="ai" onClick={() => navigate('/treinos?ia=1')}>
                  <Sparkles className="h-4 w-4" />
                  Gerar Treino com IA
                </Button>
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Card 3: Últimos treinos realizados */}
      <Card>
        <CardHeader className="flex flex-row items-center justify-between">
          <div>
            <CardTitle>Últimos treinos realizados</CardTitle>
            <CardDescription>Seu histórico recente na academia</CardDescription>
          </div>
          <Link
            to="/evolucao"
            className="text-xs font-semibold text-emerald-400 hover:text-emerald-300"
          >
            Ver todos
          </Link>
        </CardHeader>
        <CardContent>
          {loading ? (
            <p className="text-sm text-slate-400">Carregando histórico...</p>
          ) : ultimosTreinos.length === 0 ? (
            <div className="rounded-xl border border-dashed border-slate-800 p-6 text-center">
              <Dumbbell className="mx-auto h-8 w-8 text-slate-600 mb-2" />
              <p className="text-sm text-slate-400">
                Nenhum treino registrado ainda. Bora começar!
              </p>
            </div>
          ) : (
            <div className="space-y-2.5">
              {ultimosTreinos.map((sessao) => (
                <Link
                  key={sessao.id}
                  to="/evolucao"
                  className="flex items-center justify-between rounded-xl border border-slate-800/80 bg-slate-950/60 p-4 hover:border-emerald-500/40 transition-colors"
                >
                  <div className="space-y-0.5">
                    <p className="text-sm font-bold text-slate-100">{sessao.nome_treino}</p>
                    <p className="text-xs text-slate-400">{formatDateBR(sessao.data_treino)}</p>
                  </div>
                  <div className="flex items-center gap-2">
                    {sessao.detalhes?.substituicoes &&
                      sessao.detalhes.substituicoes.length > 0 && (
                        <Badge variant="amber">
                          {sessao.detalhes.substituicoes.length} substituição(ões)
                        </Badge>
                      )}
                    {sessao.duracao_minutos && (
                      <span className="flex items-center gap-1 text-xs font-medium text-slate-300">
                        <Clock className="h-3.5 w-3.5 text-emerald-400" />
                        {sessao.duracao_minutos} min
                      </span>
                    )}
                  </div>
                </Link>
              ))}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  )
}
