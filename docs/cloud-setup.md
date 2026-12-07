# Integração Neon e Vercel

## Projetos selecionados

- GitHub: `hellenramoss/elo`.
- Vercel: `elo`, equipe `ievp`, projeto `prj_AGY9B5bBamenr52gUIrEcbpz7v3Q`.
- Neon: `Elo`, projeto `winter-fire-15350869`, região AWS us-east-2.
- Banco principal: branch `production`, `br-withered-sea-beizuqzw`.
- Desenvolvimento: branch isolada `elo-development`, `br-broad-math-beuz3y1x`.

Não há credenciais neste arquivo. A branch de desenvolvimento contém contas `example.test` e registros fictícios criados pelos testes de integração; não deve receber dados reais.

## Sequência de configuração

1. Aplicar `db/001_account_state.sql` na branch de desenvolvimento e testar antes de aplicar na branch principal. A migração só cria uma tabela nova e restringe seus privilégios públicos; não remove dados nem altera tabelas do Neon Auth.
2. Manter o Neon Auth gerenciado já existente. Não criar outro provedor ou habilitar Data API.
3. Registrar as origens exatas no Neon Auth. Produção: domínios existentes `https://elo-flax.vercel.app`, `https://elo-ievp.vercel.app` e `https://elo-git-main-ievp.vercel.app`. Para cada preview que precise de login, autorizar sua origem exata na branch de desenvolvimento.
4. No projeto Vercel, definir `DATABASE_URL` como variável criptografada de servidor e `NEON_AUTH_BASE_URL`; ambas devem corresponder à mesma branch. Definir `VITE_NEON_AUTH_URL` com a URL pública dessa branch. Produção usa `production`; previews usam `elo-development`.
5. Publicar o commit testado e verificar cadastro, login, logout, sessão após recarregar, salvar/carregar, recusa sem token e conflito de revisão. Não desabilitar a proteção de deploy existente.

## Testes reais locais

Com `.env.local` apontando exclusivamente para a branch de desenvolvimento:

```sh
npm run dev:api
npm run dev -- --port 3001
ELO_TEST_URL=http://localhost:3001 ELO_AUTH_E2E=1 npx playwright test e2e/account.spec.ts
```

Autorizar `http://localhost:3001` no Neon Auth antes de executar. O teste cria contas fictícias, verifica cadastro/login/logout, isolamento, token inválido, sessão persistente e conflito entre revisões. Nenhuma credencial ou sessão é gravada como artefato de teste. O teste real fica desativado no CI comum, que não recebe segredos do banco.

## Antes de dados reais

Configurar remetente próprio e recuperação de acesso, política de retenção/exclusão, validação de email, proteção dos caches locais, regras de acesso dos futuros cuidadores e revisão da aplicação. A configuração atual é uma etapa de validação do produto.
