# Prompt 3 — Dashboard principal (Responsivo)

Agora vamos criar o dashboard principal do sistema **"Meu Treino"**. Essa é a primeira tela que o usuário vê após fazer login. Ela deve funcionar perfeitamente tanto no celular (uso na academia) quanto no desktop.

## Layout Responsivo
- **Desktop:** Menu lateral fixo com o logotipo **"Meu Treino"** no topo e as opções: Dashboard, Meus Treinos, Evolução, Perfil e botão de Sair (logout).
- **Mobile:** Cabeçalho compacto com o logotipo e botão de Sair + barra de navegação inferior fixa (bottom navigation) com acesso rápido a Dashboard, Treinos, Evolução e Perfil.
- Área principal com os cards de resumo e atalho para iniciar o treino do dia.

## Cards de informação
O dashboard deve exibir 3 cards principais:

### Card 1 — Treinos na semana
- Exibe quantos treinos foram concluídos na semana atual (domingo a sábado) em relação à meta semanal configurada no perfil do usuário (ex: `3 / 4 treinos`).

### Card 2 — Próximo treino sugerido
- Exibe o nome e o foco muscular do próximo treino na sequência (baseado no último registro em `sessoes_treino` e na ordem dos `treinos` ativos).
- Botão em destaque **"Iniciar Treino"** que redireciona direto para o modo de execução (`/treinos/:id/executar` ou `/treinos/:id`).
- Se ainda não houver treinos cadastrados, exibir botão **"Criar ou Gerar Treino com IA"**.

### Card 3 — Últimos treinos realizados
- Exibe uma lista resumida dos últimos 3 treinos concluídos (nome do treino, data e duração).
- Cada item deve ser clicável para ver os detalhes do histórico.
- Se não houver treinos registrados ainda, exibir a mensagem `"Nenhum treino registrado ainda. Bora começar!"`.

## Regras importantes
- Todos os dados devem ser carregados do Neon em tempo real.
- Exibir apenas dados do usuário logado (`usuario_id = auth.uid()`).
- Layout 100% responsivo (sem scroll horizontal, botões grandes fáceis de tocar no celular).

## Design
- Seguir o mesmo padrão visual moderno e esportivo da tela de autenticação.
- Cards com visual limpo, bom espaçamento e hierarquia clara.
