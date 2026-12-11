# Prompt 4 — Gestão de Treinos e Modo Treino Ativo

Agora vamos criar as telas de listagem, cadastro/edição de fichas de treino e o modo de execução na academia.

## Tela de listagem de treinos (`/treinos`)
- Exibir todas as fichas de treino cadastradas pelo usuário logado (ex: Treino A, Treino B, Treino C).
- Cada card de treino exibe: nome, foco muscular, quantidade de exercícios, tag se foi gerado por IA e data da última execução.
- Campo de busca por nome ou grupo muscular no topo.
- Botões no topo: **"Novo Treino Manual"** e **"Gerar Treino com IA"** (o fluxo completo da IA será conectado no Prompt 6).
- Em cada card: ações para **Iniciar Treino**, **Editar** e **Excluir** (com confirmação).
- Se não houver treinos cadastrados, exibir `"Nenhum treino cadastrado ainda"`.

## Formulário de cadastro/edição de treino (`/treinos/novo` e `/treinos/:id/editar`)
Organizado em 2 seções claras:

### Seção 1 — Dados da Ficha
- Nome do treino (texto, obrigatório — ex: "Treino A — Superior")
- Foco muscular (texto — ex: "Peito, Ombros e Tríceps")
- Dia da semana sugerido (seleção opcional: Segunda a Domingo ou Livre)
- Ordem na rotação (número)
- Treino ativo (switch sim/não)

### Seção 2 — Exercícios do Treino
Lista dinâmica onde o usuário pode adicionar, reordenar ou remover exercícios. Cada exercício possui:
- Nome do exercício (texto, obrigatório — ex: "Supino Reto na Máquina")
- Aparelho / Equipamento (texto — ex: "Máquina Articulada", "Halteres", "Polia")
- Grupo muscular (seleção: Peito, Costas, Ombros, Bíceps, Tríceps, Quadríceps, Posterior, Glúteos, Panturrilha, Abdômen, Cardio)
- Séries (número, ex: 4)
- Repetições (texto, ex: "8-12" ou "12")
- Carga atual em kg (número, opcional)
- Tempo de descanso em segundos (número, ex: 60)
- Observações de execução (texto livre)

## Tela de Execução / Modo Treino Ativo (`/treinos/:id/executar`)
Pensada especificamente para usar no celular durante o treino na academia:
- Exibe os exercícios da ficha em formato de cards interativos.
- Para cada exercício:
  - Checklist das séries (marcar cada série concluída).
  - Inputs rápidos para ajustar a carga (kg) e repetições reais feitas naquele dia.
  - Cronômetro de descanso integrado (botão para iniciar contagem regressiva conforme os segundos do exercício).
  - Botão bem visível **"Aparelho em uso? Substituir"** em cada card de exercício (no Prompt 6, este botão acionará o Gemini para sugerir substituições dinâmicas; por enquanto, deixar o botão visível com um estado/modal placeholder).
- Botão fixo no rodapé: **"Finalizar e Salvar Treino"**, que registra a sessão na tabela `sessoes_treino` do Neon (calculando duração e salvando cargas/substituições) e redireciona para o Dashboard ou Histórico.

## Regras importantes
- O único campo obrigatório na ficha é o nome do treino (e o nome em cada exercício adicionado).
- Vincular sempre ao usuário logado via `usuario_id`.
- Exibir mensagens claras de sucesso/erro ao salvar ou excluir.
