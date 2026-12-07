# Elo

Conexão e cuidado em cada etapa: preparação e FIV, gravidez e cuidados após o nascimento.

Implementação original. Pregnancy+ e BabyNest são referências de produto; nenhum código, texto ou modelo desses aplicativos foi incorporado.

## Versão atual — 0.2

Protótipo web responsivo em português, para validar a experiência no navegador do computador e do celular. **Não é ainda um aplicativo nativo nem um produto clínico pronto para uso.**

- Três fases navegáveis, com mudança manual e histórico próprio.
- Preparação/FIV: seleção de etapa, data de referência, idade do embrião e contagem dos dias após transferência.
- Gravidez: contagem de semanas a partir de uma referência informada pela usuária.
- Pós-nascimento: registros de mamada, fralda, sono, medicamento, banho, choro, crescimento, consulta e pós-parto.
- Alimentação estruturada: peito (mama e duração), leite ordenhado ou fórmula (volume em ml); fraldas por conteúdo e sono por duração.
- Cronômetro persistente de mamada ou sono, com pausa, retomada, descarte confirmado e encerramento que cria um registro. Um cronômetro por vez; o tempo continua ao fechar a página se não estiver pausado.
- Resumo da rotina: mamadas e trocas registradas e duração do sono dos registros iniciados no dia. Registros antigos de texto não são convertidos em durações presumidas.
- Registros com tipo, data, horário, detalhes e nota; histórico, exclusão e exportação JSON de todas as fases.
- Persistência no navegador com recuperação de dados inválidos e aviso quando o armazenamento falha.
- Cena 3D interativa em Three.js com rotação, zoom, destaque, isolamento de estruturas e corte esquemático do endométrio. Botões permitem exploração por teclado. A renderização ocorre sob demanda e o módulo 3D é carregado separadamente.
- Estudo visual geométrico do bebê. **Não tem fidelidade anatômica, não varia por semana e não deve ser interpretado clinicamente.**

### Executar

Node.js 22.12+ (ou versão LTS compatível com o Vite instalado).

```sh
npm ci
npm run dev
```

Abra `http://localhost:3000`. Para gerar a versão estática: `npm run build`. Para servi-la localmente: `npm run preview`.

### Verificações

```sh
npm test
npm run build
npm run test:e2e
```

Os testes de navegador usam `/usr/bin/chromium` quando presente. Em outra máquina, defina `CHROMIUM_PATH` ou instale o navegador gerenciado com `npx playwright install chromium` (em Linux, pode ser necessário `--with-deps`). Os testes cobrem os três módulos, registros, persistência, exportação, exclusão, layout móvel, WebGL, controles 3D e recuperação de cronômetros. O GitHub Actions executa build, testes de regras e de navegador.

### Dados e limitações

Explore com **dados fictícios**. Os registros ficam no `localStorage` deste navegador, sem criptografia fornecida pelo app, autenticação, backup ou sincronização. Limpar os dados do navegador remove o histórico. As exportações contêm o que foi registrado e precisam ser guardadas com cuidado.

Medicamentos são registros de prescrições externas; não há cálculo de dose, prescrição ou lembretes nesta versão. Mamadas e sono podem ser registrados manualmente ou com cronômetro. Os tempos usam o relógio do dispositivo; alterar esse relógio pode afetar a contagem. O protótipo é de uso em uma aba, sem coordenação entre abas simultâneas. Não há diagnóstico, avaliação de implantação, cálculo de probabilidade de gravidez ou transições automáticas.

A biblioteca diária/semanal, agenda com notificações, modelos anatômicos por fase, múltiplos ciclos/crianças e compartilhamento com cuidadores são próximos marcos, não funcionalidades prontas. O conteúdo atual é introdutório e precisa de revisão médica e referências antes de uso real. As fontes tipográficas são carregadas do Google Fonts; a interface usa fontes locais de fallback quando offline. Não há funcionamento offline completo/PWA nesta entrega.

## Documentação

- [Arquitetura e decisões](docs/architecture.md)
- [Escopo e evolução](docs/product.md)
- [Produção 3D](docs/3d.md)

Código reservado à titular do repositório; nenhuma licença de distribuição aberta foi definida nesta entrega.
