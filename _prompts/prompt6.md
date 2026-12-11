Você é um desenvolvedor full-stack sênior especializado em React, Neon, Vercel Serverless Functions e integração de LLMs. Sua tarefa é implementar a funcionalidade completa de **IA do Gemini embarcada** dentro do sistema **"Meu Treino"** para dois fluxos principais:
1. **Gerar opções de treino de forma dinâmica** com base no perfil do usuário (`perfis_treino`).
2. **Substituição dinâmica de aparelho/exercício em tempo real** durante o treino (quando o aparelho da lista estiver em uso na academia).

# STACK
- React (Vite) + TypeScript + Tailwind CSS
- Neon (PostgreSQL via `@neondatabase/neon-js`)
- Vercel Serverless Functions (`api/gerar-treino.ts` e `api/substituir-exercicio.ts`)
- Google Gen AI SDK (`@google/genai`) → Modelo: `gemini-2.5-flash` (ou superior da família Flash)

# REGRAS DE SEGURANÇA E INFRAESTRUTURA
1. **Segurança da API Key:** A `GEMINI_API_KEY` deve ser consumida estritamente no backend (`process.env.GEMINI_API_KEY`). Nunca utilize prefixo `VITE_` nem exponha chaves no frontend.
   - Adicione `GEMINI_API_KEY=""` no `.env.example` (sem valor real) e lembre o usuário de configurá-la no `.env` local e nas variáveis de ambiente da Vercel.
2. **Roteamento na Vercel e Desenvolvimento Local:**
   - Atualize o `vercel.json` para que o rewrite da SPA **não** intercepte rotas `/api/*`:
     ```json
     {
       "$schema": "https://openapi.vercel.sh/vercel.json",
       "rewrites": [
         {
           "source": "/((?!api/).*)",
           "destination": "/index.html"
         }
       ]
     }
     ```
   - **Ambiente local (`npm run dev`):** O Vite puro não executa funções da pasta `api/`. Configure um middleware de desenvolvimento no `vite.config.ts` para que `POST /api/gerar-treino` e `POST /api/substituir-exercicio` funcionem localmente durante o `npm run dev`.
3. **Structured Outputs (Crucial):** Em ambas as funções, configure a chamada do `@google/genai` com `responseMimeType: "application/json"` e `responseSchema` para garantir que o Gemini retorne JSON válido sem blocos markdown ou texto extra.

---

# SERVERLESS FUNCTION 1: `/api/gerar-treino` (`api/gerar-treino.ts`)
Recebe os dados do perfil do usuário (`objetivo`, `nivel_experiencia`, `dias_por_semana`, `duracao_media_min`, `restricoes_lesoes`, `equipamentos_disponiveis`, `observacoes`) e preferências opcionais (ex.: foco desejado no momento, número de divisões A/B/C/D).

### Formato JSON esperado:
```json
{
  "treinos": [
    {
      "nome": "Treino A — Peito, Ombros e Tríceps",
      "foco_muscular": "Peito, Ombros e Tríceps",
      "dia_semana": "Segunda-feira",
      "exercicios": [
        {
          "nome": "Supino Reto com Halteres",
          "aparelho": "Banco Reto + Halteres",
          "grupo_muscular": "Peito",
          "series": 4,
          "repeticoes": "8-12",
          "descanso_seg": 90,
          "observacoes": "Controlar a descida em 2 segundos."
        }
      ]
    }
  ]
}
```
### Regras do Prompt Interno:
- Personal trainer especialista em musculação e biomecânica no Brasil.
- Respeitar rigorosamente quaisquer lesões ou restrições informadas (`restricoes_lesoes`).
- Adequar o volume de exercícios ao tempo disponível (`duracao_media_min`) e aos `equipamentos_disponiveis`.
- Utilizar nomes de exercícios e aparelhos comuns em academias brasileiras.

---

# SERVERLESS FUNCTION 2: `/api/substituir-exercicio` (`api/substituir-exercicio.ts`)
Recebe:
- `exercicio_atual`: nome do exercício que estava na ficha (ex: `"Cadeira Extensora"`)
- `aparelho_em_uso`: aparelho/equipamento que está ocupado (ex: `"Máquina Cadeira Extensora"`)
- `grupo_muscular`: grupo muscular alvo (ex: `"Quadríceps"`)
- `series` e `repeticoes` originais
- `restricoes_lesoes`: restrições do perfil do usuário (se houver)
- `motivo`: padrão `"Aparelho em uso na academia"` (ou outro motivo informado pelo usuário, ex: `"Desconforto articular"`)

### Formato JSON esperado (3 opções variadas):
```json
{
  "opcoes": [
    {
      "nome": "Agachamento Búlgaro com Halteres",
      "aparelho": "Halteres + Banco",
      "grupo_muscular": "Quadríceps",
      "series": 4,
      "repeticoes": "10-12",
      "descanso_seg": 90,
      "motivo_equivalencia": "Trabalha quadríceps com foco unilateral sem depender da máquina extensora.",
      "dica_execucao": "Mantenha o tronco levemente inclinado à frente e o joelho alinhado com a ponta do pé."
    }
  ]
}
```
### Regras do Prompt Interno:
- Retornar exatamente **3 opções** de substituição equivalentes para o mesmo grupo muscular.
- Priorizar variedade de equipamentos entre as 3 opções (ex.: 1 opção com halteres/peso livre, 1 opção em polia/cabo ou barra, 1 opção em outro aparelho ou peso corporal) para que o usuário tenha alternativa imediata mesmo em academia cheia.
- Respeitar rigorosamente `restricoes_lesoes` do usuário.

---

# FLUXO DO FRONTEND & INTEGRAÇÃO

## Fluxo A — Gerar Treinos com IA (`/treinos` ou modal/página dedicada)
1. Ao clicar em **"Gerar Treino com IA"**, o usuário pode revisar/ajustar rapidamente o foco ou quantidade de treinos (pré-preenchido com seu `perfis_treino`) e clicar em **"Gerar com Gemini"**.
2. Exibir loading dinâmico (`"Analisando seu perfil..."`, `"Montando divisão de treinos..."`).
3. Exibir os treinos gerados em abas (`Treino A`, `Treino B`, etc.) permitindo editar nomes, séries, repetições, aparelhos ou remover/adicionar exercícios antes de salvar.
4. Botão **"Salvar Treinos na Minha Lista"**: insere os treinos na tabela `treinos` do Neon (`gerado_por_ia: true`) e atualiza a listagem.

## Fluxo B — Substituição Dinâmica no Modo Treino Ativo (`/treinos/:id/executar`)
1. Em cada card de exercício durante o treino, o botão **"Aparelho em uso? Substituir"** abre um modal/drawer rápido (mobile-friendly).
2. O modal permite confirmar o motivo (padrão `"Aparelho em uso"`) ou digitar uma observação rápida (ex: `"Só tenho halteres livres"`), e aciona `POST /api/substituir-exercicio`.
3. Exibe as **3 opções recomendadas pelo Gemini** com equipamento, séries/reps, motivo da equivalência e dica de execução.
4. Ao tocar em **"Usar esta opção"**:
   - Substitui o exercício apenas na sessão ativa atual (registrando no JSON `detalhes` da `sessoes_treino` qual foi o exercício original e qual foi o substituto escolhido).
   - Opcionalmente oferece um toggle/botão para atualizar também a ficha permanente caso o usuário prefira.

# TRATAMENTO DE ERROS E RESILIÊNCIA
- Utilizar `Alert` (`@/components/ui/alert`) para feedback amigável de erro/sucesso.
- Se a API falhar ou estourar o tempo limite, exibir mensagem clara com botões **Tentar novamente** ou **Preencher/Substituir manualmente**.
- Validar respostas com `try/catch` ao fazer `JSON.parse()` para evitar crashes na interface.

# NÃO FAZER
- Não faça chamadas diretas para a API do Gemini a partir do frontend.
- Não exponha `GEMINI_API_KEY` com prefixo `VITE_`.
- Não deixe o rewrite `/(.*)` do `vercel.json` sobrescrevendo `/api/*`.
- Não hardcodeie labels de interface em inglês.

# ENTREGÁVEIS DESEJADOS
1. Serverless Functions `api/gerar-treino.ts` e `api/substituir-exercicio.ts` configuradas para o Gemini (`@google/genai`) + suporte local no `vite.config.ts` + `vercel.json` + `.env.example`.
2. Interface completa de geração de treinos por IA e substituição dinâmica de aparelhos no modo treino ativo, com persistência no Neon.
3. Validação final com `npm run lint` e `npm run build` sem erros.
