# Arquitetura

## Implementado

React + TypeScript + Vite, interface web adaptada ao celular. Three.js renderiza cenas originais. A primeira entrega web permite testar a proposta visual e o fluxo antes de investir na distribuição nativa.

```mermaid
flowchart TD
  UI[React: fases, diário, histórico] --> DOMAIN[Domínio: datas, tipos e validação]
  UI --> SCENE[Three.js: cenas esquemáticas]
  UI --> LOCAL[localStorage: dados deste navegador]
  UI --> EXPORT[Exportação JSON]
```

- `src/domain.ts`: tipos e regras independentes da interface; datas civis calculadas em UTC para evitar diferença em transições de horário de verão.
- `src/content.ts`: conteúdo de apresentação separado da interface.
- `src/Scene.tsx`: ciclo de vida do WebGL, controles, seleção e descarte de recursos.
- `src/App.tsx`: navegação, formulários acessíveis com dialog nativo e persistência.
- `src/domain.test.ts` e `e2e`: regras de contagem e fluxos reais de navegador.

As datas iniciais ficam vazias. O aplicativo não inventa uma gravidez ou um ciclo, e a escolha de fase nunca é inferida a partir do calendário. Selecionar outra etapa de FIV limpa a data anterior para não reaproveitar uma âncora incorreta.

## Evolução proposta (não implementada)

1. Separar componentes e persistência em módulos conforme surgirem requisitos de sincronização.
2. Modelar pessoa, ciclo de tratamento, transferência, gestação, criança, cuidador, exame, prescrição e administração como entidades distintas, identificadas por UUID. Várias crianças por gestação e várias tentativas por pessoa.
3. Backend com autenticação, banco relacional, autorização por registro, histórico de alterações e armazenamento de documentos. Definir consentimento, retenção, exportação/exclusão e recuperação antes de receber dados reais.
4. Dados locais com estratégia de proteção e sincronização, conflitos, exclusão sincronizada e migrações versionadas. O armazenamento do protótipo não deve ser transportado diretamente para produção.
5. Portal de clínicas opcional, com convite, escopo e revogação. Todo dado terá origem (paciente/clínica), autor e data; ajustes clínicos não substituem silenciosamente registros da paciente.
6. Avaliar React Native/Expo para distribuição móvel. Reaproveitar domínio, conteúdo e contratos; a interface e o renderizador precisam de adaptação e testes próprios, não uma migração automática.

## Segurança de conteúdo

O app organiza dados e apresenta educação; não recomenda doses nem conclui implantação com base em sintomas. Conteúdo clínico deve ser versionado com fontes, autoria e revisão. Modelos 3D são ilustrações, não reconstruções dos exames. Data da transferência e idade do embrião são informações distintas da idade gestacional.
