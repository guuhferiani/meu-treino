# Prompt 2 — Autenticação (Acesso Restrito ao Casal)

Vamos criar a autenticação do sistema **"Meu Treino"**. O sistema deve permitir que **somente eu e minha esposa** façamos cadastro e login. Use o Neon Auth que já está configurado no projeto Neon.

## Tela de Login
- Campo de email
- Campo de senha
- Botão "Entrar"
- Link "Primeiro acesso? Ativar conta" (leva para o cadastro)

## Tela de Cadastro (Ativação de Conta)
- Campo de nome completo
- Campo de email
- Campo de senha
- Campo de confirmar senha
- Botão "Criar conta"
- Link "Já tem conta? Faça login"

## Regras importantes de Segurança e Acesso Exclusivo
- **Restrição estrita para 2 usuários:**
  - Configurar `VITE_ALLOWED_EMAILS` (opcional como pré-validação rápida de UX) **e** validar obrigatoriamente contra a tabela `usuarios_autorizados` no Neon após autenticar no Neon Auth.
  - Se qualquer outro email tentar cadastrar ou fazer login e não estiver na tabela `usuarios_autorizados`, encerrar a sessão imediatamente (`signOut()`), não gravar na tabela `usuarios` e exibir a mensagem clara: `"Acesso restrito. Este aplicativo é exclusivo para usuários autorizados."`
- Configurar as URLs públicas do Neon Auth e Neon Data API via variáveis de ambiente no `.env` (`VITE_NEON_AUTH_URL` e `VITE_NEON_DATA_API_URL`), documentando em `.env.example` e mantendo `.env` no `.gitignore` (nunca hardcodar URLs ou chaves no código).
- Após o cadastro/login bem-sucedido de um email autorizado, salvar/garantir o registro (`nome`, `email` e o mesmo `id` UUID do Neon Auth) na tabela `usuarios` via `upsert` para evitar erros de chave estrangeira.
- Após o login bem-sucedido, redirecionar para o dashboard (`/`).
- Se o login falhar, exibir mensagem de erro clara e amigável.
- A senha deve ter no mínimo 9 caracteres.
- Manter a sessão ativa para que não seja necessário fazer login toda vez que abrir o app na academia.
- Disponibilizar botão/ação de sair (logout) para encerrar a sessão.
- Se já estiver logado e tentar acessar a tela de login, redirecionar direto para o dashboard.
- Criar o arquivo `vercel.json` na raiz do projeto com rewrite de SPA (`"source": "/(.*)"` → `"destination": "/index.html"`) para evitar erro 404 ao atualizar ou acessar rotas internas diretamente na Vercel.
- Tratar erros de origem não autorizada (`INVALID_ORIGIN` / status `403`) com mensagem clara orientando a cadastrar o domínio de produção nos **Trusted Domains** do Neon Auth.

## Stack
- React + Vite
- TypeScript
- Tailwind CSS
- Shadcn/UI
- Neon Auth (`@neondatabase/neon-js` ou SDK oficial Neon)

## Design e Responsividade
- Visual moderno, limpo e esportivo (mobile-first, pensado para uso com uma mão na academia)
- Paleta moderna de alto contraste (ex.: fundo escuro ou claro limpo com destaques em verde esmeralda/lima ou azul elétrico)
- Logotipo/título **"Meu Treino"** no topo de ambas as telas
