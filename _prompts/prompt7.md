Você é um engenheiro de cibersegurança responsável por revisar e preparar o projeto **"Meu Treino"** para produção.

# OBJETIVO
Garantir que o projeto está correto, seguro e pronto para deploy (com IA do Gemini embarcada e acesso restrito ao casal), validando código, banco de dados, variáveis de ambiente, Git e build antes de publicar.

# VERIFICAÇÃO DO PROJETO

Revise todo o projeto e valide objetivamente cada item abaixo:

## 1. Estrutura geral e build
- Todos os arquivos essenciais existem (`package.json`, `vite.config.ts`, `index.html`, `src/App.tsx`, `vercel.json`, `.gitignore`, `.env.example`, `api/gerar-treino.ts`, `api/substituir-exercicio.ts`)
- O arquivo `vercel.json` contém o rewrite de SPA preservando `/api/*`:
  `"source": "/((?!api/).*)"` → `"destination": "/index.html"`
- Não há imports quebrados ou erros de TypeScript
- Executar `npm run lint` (sem erros bloqueantes)
- Executar `npm run build` (`tsc -b && vite build`) e confirmar que a pasta `dist/` é gerada sem erros

## 2. Integração com Neon e Acesso Restrito
- Conexão estabelecida corretamente via `VITE_NEON_AUTH_URL` e `VITE_NEON_DATA_API_URL`
- Autenticação funcionando (Neon Auth) e validando estritamente contra a tabela `usuarios_autorizados` (apenas os 2 emails autorizados — você e sua esposa — conseguem acessar o app)
- Se já existir URL de produção (ex.: `https://meu-treino.vercel.app`), verificar via MCP (`list_auth_trusted_domains` / `add_auth_trusted_domain`) se o domínio está cadastrado nos **Trusted Domains** do Neon Auth na branch `production`, evitando erro de origem/login (`Invalid Login` / `INVALID_ORIGIN`)
- **RLS (Row Level Security)** habilitado e respeitado em todas as tabelas do schema `public` (`usuarios_autorizados`, `usuarios`, `perfis_treino`, `treinos`, `sessoes_treino`, `evolucao_fisica`) usando `auth.uid()`
- Operações de leitura e escrita funcionando corretamente

## 3. Variáveis de ambiente e segurança (Frontend + IA)
Verificar em todo o código (`src/` e `api/`):
- `GEMINI_API_KEY` é usada **apenas** nas Serverless Functions (`api/*.ts`) e no middleware dev do `vite.config.ts`, nunca com prefixo `VITE_` e nunca exposta no bundle do frontend
- Nenhuma chave privada, token secreto, API Key ou connection string (`postgresql://...`, `sk-...`, `SECRET`, etc.) está hardcoded ou versionada
- O frontend utiliza apenas `VITE_NEON_AUTH_URL` e `VITE_NEON_DATA_API_URL`

## 4. Arquivo `.env` e `.env.example`
Verificar se `.env` existe localmente (apenas para desenvolvimento) e se `.env.example` documenta as chaves sem valores reais:

```env
VITE_NEON_AUTH_URL="https://SEU-ENDPOINT.neonauth.REGIAO.aws.neon.tech/neondb/auth"
VITE_NEON_DATA_API_URL="https://SEU-ENDPOINT.apirest.REGIAO.aws.neon.tech/neondb/rest/v1"
GEMINI_API_KEY=""
```

## 5. `.gitignore` e rastreamento no Git
Verificar se `.gitignore` contém:
- `.env`
- `.env.*.local`
- `node_modules`
- `dist`

Confirmar com `git ls-files .env` (quando houver repositório Git) que o `.env` **não** está rastreado.

# PROBLEMAS COMUNS A IDENTIFICAR
- `GEMINI_API_KEY` exposta no frontend (`VITE_GEMINI_API_KEY`)
- Rewrite do `vercel.json` interceptando `/api/gerar-treino` ou `/api/substituir-exercicio`
- Qualquer email externo conseguindo criar conta por falta de validação na tabela `usuarios_autorizados` / RLS
- `.env` versionado ou rastreado no GitHub
- Domínio de produção (Vercel) não cadastrado nos **Trusted Domains** do Neon Auth

# DEPLOY — PASSO A PASSO
Se tudo estiver correto, verificar o estado do Git (`git status`) e gerar instruções completas para o usuário (não executar `git push` nem alterar `git config --global` sem confirmação explícita):

1. Inicializar/commitar (caso necessário), garantindo que `.env`, `node_modules/` e `dist/` **não** apareçam.
2. Configurar na Vercel:
   - Build command: `npm run build`
   - Output directory: `dist`
   - Variáveis de ambiente no painel da Vercel:
     - `VITE_NEON_AUTH_URL`
     - `VITE_NEON_DATA_API_URL`
     - `GEMINI_API_KEY`
   - Adicionar o domínio de produção da Vercel nos **Trusted Domains / Origins** do **Neon Auth**.

# NÃO FAZER
- Não ignorar erros de lint ou build antes do deploy
- Não subir `.env`, `node_modules` ou `dist` para o GitHub
- Não expor `GEMINI_API_KEY` ou connection string do banco no frontend
- Não executar `git push --force` automaticamente sem confirmação do usuário

# CRITÉRIO DE SUCESSO
- Build e lint aprovados sem erros
- Repositório sincronizado no GitHub sem arquivos sensíveis
- Sistema online funcional em produção, acessível apenas para você e sua esposa, com IA do Gemini gerando treinos e substituindo aparelhos em uso
