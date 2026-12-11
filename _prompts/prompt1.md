# Prompt 1 — Base do projeto + Neon completo

Você vai criar o banco de dados para o sistema de gestão de treinos na academia **"Meu Treino"**, de uso exclusivo de um casal (apenas 2 usuários autorizados). Você tem acesso ao Neon via MCP — verifique se o projeto `"ProjetoTreino"` (ou crie `"Meu Treino"` caso prefira um novo) já está disponível e crie toda a estrutura diretamente via MCP, sem necessidade de copiar SQL manualmente.

Crie as seguintes tabelas com todos os campos abaixo:

## Tabela `usuarios_autorizados`
Controla a lista fechada (allowlist) de quem pode acessar o aplicativo (somente eu e minha esposa):
- email (text, primary key)
- nome (text, not null)
- created_at (timestamp with time zone, gerado automaticamente com `now()`)

> **Importante:** Já insira os 2 emails autorizados (o seu e o da sua esposa) nesta tabela ao criar o banco.

## Tabela `usuarios`
- id (uuid, primary key — deve aceitar o UUID do usuário no Neon Auth para compatibilidade com `auth.uid()`, podendo ter default `gen_random_uuid()`)
- nome (text, not null)
- email (text, not null, unique)
- created_at (timestamp with time zone, gerado automaticamente com `now()`)

## Tabela `perfis_treino`
Armazena as metas, nível e restrições de cada usuário para personalizar os treinos e as recomendações da IA do Gemini:
- id (uuid, primary key, gerado automaticamente com `gen_random_uuid()`)
- usuario_id (uuid, not null, unique, foreign key → `usuarios.id` com `ON DELETE CASCADE`)
- objetivo (text — ex: Hipertrofia, Emagrecimento, Força, Condicionamento)
- nivel_experiencia (text — Iniciante, Intermediário, Avançado)
- dias_por_semana (integer — ex: 3, 4, 5, 6)
- duracao_media_min (integer — tempo disponível por treino em minutos)
- peso_atual (numeric)
- altura (numeric)
- restricoes_lesoes (text array — ex: Joelho, Lombar, Ombro, Nenhuma)
- equipamentos_disponiveis (text — ex: Academia completa, Condomínio, Halteres e máquinas)
- observacoes (text)
- updated_at (timestamp with time zone, gerado automaticamente com `now()`)

## Tabela `treinos`
Armazena as fichas/divisões de treino (ex: Treino A — Peito e Tríceps, Treino B — Costas e Bíceps):
- id (uuid, primary key, gerado automaticamente com `gen_random_uuid()`)
- usuario_id (uuid, not null, foreign key → `usuarios.id` com `ON DELETE CASCADE`)
- nome (text, not null — ex: "Treino A")
- foco_muscular (text — ex: "Peito, Ombro e Tríceps")
- dia_semana (text — opcional, ex: "Segunda-feira")
- ordem (integer, default 1)
- ativo (boolean, default true)
- exercicios (jsonb, not null — array de objetos com `id`, `nome`, `aparelho`, `grupo_muscular`, `series`, `repeticoes`, `carga_kg`, `descanso_seg`, `observacoes`)
- gerado_por_ia (boolean, default false)
- created_at (timestamp with time zone, gerado automaticamente com `now()`)

## Tabela `sessoes_treino`
Registra cada treino realizado na academia (incluindo cargas usadas e eventuais substituições de aparelhos):
- id (uuid, primary key, gerado automaticamente com `gen_random_uuid()`)
- usuario_id (uuid, not null, foreign key → `usuarios.id` com `ON DELETE CASCADE`)
- treino_id (uuid, foreign key → `treinos.id` com `ON DELETE SET NULL`)
- nome_treino (text, not null)
- data_treino (date, not null, default `CURRENT_DATE`)
- duracao_minutos (integer)
- percepcao_esforco (integer — escala de 1 a 10)
- detalhes (jsonb, not null — registro das séries, cargas e substituições feitas na sessão)
- observacoes (text)
- created_at (timestamp with time zone, gerado automaticamente com `now()`)

## Tabela `evolucao_fisica`
Registra a evolução de peso e medidas ao longo do tempo:
- id (uuid, primary key, gerado automaticamente com `gen_random_uuid()`)
- usuario_id (uuid, not null, foreign key → `usuarios.id` com `ON DELETE CASCADE`)
- data_registro (date, not null, default `CURRENT_DATE`)
- peso (numeric)
- percentual_gordura (numeric)
- observacoes (text)
- created_at (timestamp with time zone, gerado automaticamente com `now()`)

## Segurança e Row Level Security (RLS)
Após criar todas as tabelas e relacionamentos, ative o **Row Level Security (RLS)** em todas as tabelas para garantir que apenas usuários autorizados acessem o sistema e que cada usuário veja apenas os seus próprios treinos e registros.

Configure as policies (`ALL`, com `USING` e `WITH CHECK`) usando `auth.uid()`:
- `usuarios_autorizados`: permitir `SELECT` apenas para usuários autenticados cujo email coincida (`email = (auth.jwt() ->> 'email')` ou via `auth.uid()`), bloqueando inserções/alterações públicas.
- `usuarios`: `id = auth.uid()` e `EXISTS (SELECT 1 FROM usuarios_autorizados ua WHERE lower(ua.email) = lower(usuarios.email))`
- `perfis_treino`, `treinos`, `sessoes_treino`, `evolucao_fisica`: `usuario_id = auth.uid()`

Neon Auth está habilitado no banco.

Por fim, confirme que tudo foi criado corretamente listando as tabelas, seus campos e as políticas RLS ativas.
