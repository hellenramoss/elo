# Arquitetura

## Implementado

React + TypeScript + Vite, interface web adaptada ao celular. Three.js renderiza cenas originais. Neon Auth gerencia identidade e uma função Vercel acessa Lakebase Postgres via driver HTTP do Neon. A interface continua utilizável sem conta quando a autenticação não está configurada.

```mermaid
flowchart TD
  UI[React: fases, diário, histórico] --> DOMAIN[Domínio: datas, tipos e validação]
  UI --> SCENE[Three.js: cenas esquemáticas]
  UI --> LOCAL[localStorage: dados deste navegador]
  UI --> EXPORT[Exportação JSON e despesas CSV]
  UI --> AUTH[Neon Auth: sessão em cookie]
  AUTH --> JWT[JWT obtido sob demanda]
  UI --> API[API Vercel: GET e PUT /api/state]
  JWT --> API
  API --> DB[Neon: snapshot por user_id e revisão]
```

- `src/domain.ts`: tipos e regras independentes da interface; datas civis calculadas em UTC para evitar diferença em transições de horário de verão.
- `src/care.ts`: campos estruturados de rotina, validação, contagem dos cronômetros, criação de registros e resumo diário.
- `src/fertility.ts`, `FertilityFields.tsx` e `FertilityPanel.tsx`: dados de ultrassom/sintomas, validação, histórico e acompanhamento após transferência.
- `src/CareFields.tsx` e `src/CarePanel.tsx`: formulários e controles da rotina do bebê.
- `src/cycles.ts` e `CycleManager.tsx`: ciclos, configurações por tentativa, migração e importação explícita do modo local.
- `src/money.ts` e `ExpensePanel.tsx`: entrada BRL em centavos, totais e CSV com proteção de fórmulas.
- `src/content.ts`: conteúdo de apresentação separado da interface.
- `src/Scene.tsx`: ciclo de vida do WebGL, controles, seleção e descarte de recursos.
- `src/App.tsx`: navegação, formulários acessíveis com dialog nativo e persistência.
- `src/domain.test.ts` e `e2e`: regras de contagem e fluxos reais de navegador.

As datas iniciais ficam vazias. O aplicativo cria um agrupamento inicial sem datas e não inventa uma gravidez ou tratamento, e a escolha de fase nunca é inferida a partir do calendário. Selecionar outra etapa de FIV limpa a data anterior para não reaproveitar uma âncora incorreta.

O formato local atual é a versão 3. A chave `elo.prototype.v1` foi preservada para ler e migrar as versões 1 e 2 sem perder registros. A migração mantém textos legados, aceita somente campos estruturados compatíveis com o tipo do registro e descarta um cronômetro malformado sem apagar o diário. A exportação inclui o cronômetro em andamento. Não há importação de arquivos nesta versão.

O cronômetro armazena o instante de início, o tempo acumulado e o instante da última retomada. O intervalo atual é calculado a partir do relógio do dispositivo, sem depender da execução contínua de um intervalo do navegador. Pausas não entram na duração. Ao encerrar, a atualização insere o registro e remove o cronômetro ativo de uma só vez. O resumo diário agrupa pelo dia local de início, inclusive quando um sono cruza a meia-noite; não é um relatório das horas de sono dentro de um dia civil.

O módulo de Three.js é carregado com importação dinâmica. A cena renderiza ao redimensionar, selecionar, girar e aproximar, sem um loop contínuo em repouso. A geometria atual permanece esquemática.

Na versão 0.4 foram introduzidos os dados estruturados de FIV. `fertility` nos registros e `betaDate` nas configurações são campos opcionais, aceitos pela API, para manter compatibilidade com snapshots antigos. Dados estruturados incompatíveis são removidos na recuperação local sem apagar o texto legado; a API recusa payloads inválidos. Editar atualiza o registro pelo mesmo ID e mantém `createdAt`, sem criar uma duplicata. Não há histórico de revisões por registro nesta etapa.

Na versão 0.5, snapshots v3 incluem `cycles`, `activeCycleId`, `cycleId` obrigatório nos registros de FIV e `costCents` opcional em todos os registros. As configurações de tratamento no topo espelham o ciclo selecionado; a API valida essa igualdade e as referências de ciclo. Legados v1/v2 são migrados no navegador e na leitura/gravação da API, sem reescrita do banco durante GET. Registros antigos de FIV ficam em “Histórico anterior”; referências locais inválidas são preservadas em “Registros recuperados”. Importar do modo local cria agrupamentos próprios e mantém deduplicação por ID. Não há migração de tabela, pois o documento continua JSONB.

Valores são inteiros de 0 a 1.000.000.000 centavos por registro, com no máximo 10.000 registros por snapshot. Ausência não equivale a zero. Totais e CSV consideram o ciclo/fase em foco; a FIV também mostra a soma de todos os seus ciclos. Não há controle de parcelas ou reembolsos.

## Evolução proposta (não implementada)

1. Separar componentes e persistência em módulos conforme surgirem requisitos de sincronização.
2. Modelar pessoa, ciclo de tratamento, transferência, gestação, criança, cuidador, exame, prescrição e administração como entidades distintas, identificadas por UUID. Várias crianças por gestação e várias tentativas por pessoa.
3. Evoluir o backup autenticado para entidades relacionais, autorização por registro, histórico de alterações e armazenamento de documentos. Definir consentimento, retenção, exportação/exclusão e recuperação antes de receber dados reais.
4. Dados locais com estratégia de proteção e sincronização, conflitos, exclusão sincronizada e migrações versionadas. O armazenamento do protótipo não deve ser transportado diretamente para produção.
5. Portal de clínicas opcional, com convite, escopo e revogação. Todo dado terá origem (paciente/clínica), autor e data; ajustes clínicos não substituem silenciosamente registros da paciente.
6. Avaliar React Native/Expo para distribuição móvel. Reaproveitar domínio, conteúdo e contratos; a interface e o renderizador precisam de adaptação e testes próprios, não uma migração automática.

## Segurança de conteúdo

O app organiza dados e apresenta educação; não recomenda doses nem conclui implantação com base em sintomas. Conteúdo clínico deve ser versionado com fontes, autoria e revisão. Modelos 3D são ilustrações, não reconstruções dos exames. Data da transferência e idade do embrião são informações distintas da idade gestacional.

## Backup autenticado — 0.3

- A sessão do SDK Neon é restaurada ao abrir o app; JWTs não são copiados pelo Elo para o localStorage. O token assinado é obtido sob demanda para cada operação na API.
- A API valida EdDSA, JWKS, emissor, audiência, expiração e sujeito. O `user_id` vem exclusivamente do token. A função nunca aceita um proprietário enviado pelo navegador.
- `public.elo_account_state` guarda um snapshot JSONB por usuária e uma revisão inteira. Não é uma implementação de prontuário nem do futuro modelo relacional de ciclos/crianças.
- Escritas usam `If-Match`. A primeira gravação só insere se ainda não existir snapshot; alterações seguintes só atualizam a revisão esperada. Conflitos retornam 409.
- Limite de 1 MiB por snapshot, validação estrutural, limite de registros e consultas parametrizadas. As respostas da API são `private, no-store`; erros não incluem documentos, tokens ou credenciais.
- A API não oferece acesso SQL direto ao navegador. A tabela não tem privilégios de PUBLIC. As credenciais do banco ficam nas variáveis protegidas do servidor.
- Sair encerra a sessão do navegador, mas um JWT já emitido pode permanecer válido até expirar. O cache local da conta continua no dispositivo e é separado do modo local e de outras contas; não é criptografado pelo aplicativo.
- A gravação é manual. O carregamento pede confirmação e substitui a cópia local daquela conta. Importar registros do modo local é uma ação separada e não os envia automaticamente.
