export interface Exercicio {
  id: string
  nome: string
  aparelho: string
  grupo_muscular: string
  series: number
  repeticoes: string
  carga_kg?: number | null
  descanso_seg: number
  observacoes?: string | null
}

export interface Treino {
  id: string
  usuario_id: string
  nome: string
  foco_muscular: string | null
  dia_semana: string | null
  ordem: number
  ativo: boolean
  exercicios: Exercicio[]
  gerado_por_ia: boolean
  created_at: string
}

export interface Usuario {
  id: string
  nome: string
  email: string
  created_at: string
}

export interface PerfilTreino {
  id: string
  usuario_id: string
  objetivo: string | null
  nivel_experiencia: string | null
  dias_por_semana: number | null
  duracao_media_min: number | null
  peso_atual: number | null
  altura: number | null
  restricoes_lesoes: string[] | null
  equipamentos_disponiveis: string | null
  observacoes: string | null
  dias_limite_inatividade: number | null
  ultimo_reset_cargas: string | null
  updated_at: string
}

export interface SubstituicaoRegistrada {
  exercicio_original: string
  aparelho_original: string
  exercicio_substituto: string
  aparelho_substituto: string
  motivo: string
}

export interface ExercicioExecutado {
  id: string
  nome: string
  aparelho: string
  grupo_muscular: string
  series_planejadas: number
  series_concluidas: number
  repeticoes: string
  carga_kg: number | null
  substituido?: boolean
  exercicio_original?: string
}

export interface SessaoTreino {
  id: string
  usuario_id: string
  treino_id: string | null
  nome_treino: string
  data_treino: string
  duracao_minutos: number | null
  percepcao_esforco: number | null
  detalhes: {
    exercicios?: ExercicioExecutado[]
    substituicoes?: SubstituicaoRegistrada[]
  }
  observacoes: string | null
  created_at: string
}

export interface EvolucaoFisica {
  id: string
  usuario_id: string
  data_registro: string
  peso: number | null
  percentual_gordura: number | null
  observacoes: string | null
  created_at: string
}

export interface OpcaoSubstituicaoIA {
  nome: string
  aparelho: string
  grupo_muscular: string
  series: number
  repeticoes: string
  descanso_seg: number
  motivo_equivalencia: string
  dica_execucao: string
}
