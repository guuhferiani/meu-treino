# Prompt 5 — Perfil de Treino, Evolução Física e Histórico

Agora vamos criar as páginas de **Perfil de Treino** (`/perfil`) e **Evolução & Histórico** (`/evolucao`), carregando e salvando tudo em tempo real no Neon.

## Página 1 — Meu Perfil de Treino (`/perfil`)
Estes dados servem de contexto direto para a IA do Gemini gerar treinos e substituições personalizadas:
- **Aba 1 — Dados & Medidas:**
  - Nome completo (exibição/edição)
  - Peso atual em kg (número — exibe "kg" automaticamente)
  - Altura em cm (número — exibe "cm" automaticamente)
  - IMC (calculado automaticamente, somente leitura)
- **Aba 2 — Objetivos & Rotina:**
  - Objetivo principal (seleção: Hipertrofia, Emagrecimento, Força, Resistência, Condicionamento Geral)
  - Nível de experiência (seleção única: Iniciante, Intermediário, Avançado)
  - Dias disponíveis por semana (número de 1 a 7)
  - Tempo médio por treino em minutos (ex: 45, 60, 90)
  - Equipamentos disponíveis (texto/seleção — ex: "Academia completa", "Academia de condomínio", "Halteres e banco")
- **Aba 3 — Restrições & Lesões:**
  - Lesões ou limitações físicas (múltipla escolha: Joelho, Lombar, Ombro, Punho/Cotovelo, Pescoço/Cervical, Tornozelo) + opção "Nenhuma" (ao marcar "Nenhuma", desmarcar as demais opções e vice-versa) + campo para adicionar livremente
  - Observações gerais para a IA (texto livre)
- Botão **"Salvar perfil"** (faz `upsert` na tabela `perfis_treino`) com mensagem de sucesso/erro.

## Página 2 — Evolução Física & Histórico (`/evolucao`)
Organizada em 2 seções principais:

### Seção 1 — Evolução de Peso e Composição
- Gráfico de evolução de peso sempre visível (exibindo o peso registrado ao longo do tempo).
- Se não houver registros ainda, o gráfico deve aparecer vazio com a mensagem `"Nenhum registro de evolução ainda"`.
- Lista de registros em ordem cronológica decrescente (mais recente primeiro) com: data, peso, % de gordura e observações.
- Botão **"Novo Registro"** que abre um modal com:
  - Data do registro (preenchida com hoje, editável)
  - Peso atual em kg (número)
  - % de gordura (número, opcional)
  - Observações (texto livre)
  - Botão **"Salvar registro"** (atualiza gráfico e lista automaticamente).

### Seção 2 — Histórico de Treinos Realizados
- Lista de todas as sessões em `sessoes_treino` em ordem cronológica decrescente (mais recente primeiro), exibindo: nome do treino, data, duração, percepção de esforço (RPE) e se houve substituições de aparelhos.
- Ao clicar em uma sessão do histórico, expandir/abrir um modal com os detalhes completos (exercícios executados, cargas, séries/reps e substituições feitas).
- Se não houver sessões ainda, exibir `"Nenhum treino realizado ainda"`.

## Regras importantes
- Todos os dados devem ser carregados e persistidos no Neon em tempo real, isolados por `usuario_id = auth.uid()`.
- Layout totalmente responsivo (mobile-first e desktop).
