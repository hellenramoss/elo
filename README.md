# Elo

Conexão e cuidado em cada etapa: preparação e FIV, gravidez e cuidados após o nascimento.

Implementação original. Pregnancy+ e BabyNest são referências de produto; nenhum código, texto ou modelo desses aplicativos foi incorporado.

## Versão atual — 0.5

Protótipo web responsivo em português, para validar a experiência no navegador do computador e do celular. **Não é ainda um aplicativo nativo nem um produto clínico pronto para uso.**

- Três fases navegáveis, com mudança manual e histórico próprio.
- Ciclos de FIV separados: nome, datas, situação, resultado informado, anotações, etapa, transferência e beta independentes. Exames, medicamentos e diário pertencem ao ciclo selecionado.
- Valor opcional em reais em todos os tipos de registro, nas três fases; despesas avulsas, totais por ciclo/fase e total de FIV, categorias e exportação CSV. Campo vazio difere de custo zero.
- Preparação/FIV: seleção de etapa, data de referência, idade do embrião e contagem dos dias após transferência.
- Ultrassons de FIV com espessura endometrial e medidas dos folículos separadas por ovário; histórico tabular e gráfico de até oito medidas do endométrio.
- Diário após a transferência com navegação por dia, sintomas por data/intensidade e data do beta cadastrada conforme orientação da clínica. Nenhum evento de implantação é presumido.
- Edição de registros, mantendo o identificador e a data original de criação. Exames antigos de texto continuam disponíveis e não são convertidos em medidas presumidas.
- Gravidez: contagem de semanas a partir de uma referência informada pela usuária.
- Pós-nascimento: registros de mamada, fralda, sono, medicamento, banho, choro, crescimento, consulta e pós-parto.
- Alimentação estruturada: peito (mama e duração), leite ordenhado ou fórmula (volume em ml); fraldas por conteúdo e sono por duração.
- Cronômetro persistente de mamada ou sono, com pausa, retomada, descarte confirmado e encerramento que cria um registro. Um cronômetro por vez; o tempo continua ao fechar a página se não estiver pausado.
- Resumo da rotina: mamadas e trocas registradas e duração do sono dos registros iniciados no dia. Registros antigos de texto não são convertidos em durações presumidas.
- Registros com tipo, data, horário, detalhes e nota; histórico, exclusão e exportação JSON de todas as fases.
- Persistência no navegador com recuperação de dados inválidos e aviso quando o armazenamento falha.
- Cena 3D interativa em Three.js com rotação, zoom, destaque, isolamento de estruturas e corte esquemático do endométrio. Botões permitem exploração por teclado. A renderização ocorre sob demanda e o módulo 3D é carregado separadamente.
- Estudo visual geométrico do bebê. **Não tem fidelidade anatômica, não varia por semana e não deve ser interpretado clinicamente.**
- Cadastro e login opcionais via Neon Auth. As cópias locais ficam separadas por conta.
- Backup manual no Neon: salvar, consultar e carregar a cópia da conta. A API valida o token e usa revisões para impedir sobrescrita silenciosa por outro dispositivo.
- O histórico do modo local só é copiado para o espaço da conta por ação explícita. Copiar não envia: ainda é preciso clicar em **Salvar na conta**.

### Executar

Node.js 22.12+ (ou versão LTS compatível com o Vite instalado).

```sh
npm ci
npm run dev
```

Abra `http://localhost:3000`. Para gerar a versão estática: `npm run build`. Para servi-la localmente: `npm run preview`.

Para desenvolver com contas, copie `.env.example` para `.env.local` e configure a branch de desenvolvimento. Execute `npm run dev:api` em outro terminal. O Vite encaminha `/api` para essa API local na porta 3002. Em ambientes que exigem proxy HTTP, execute o servidor com a opção Node `--use-env-proxy`, preservando as variáveis de rede fornecidas pelo ambiente.

Na Vercel, `api/state.ts` vira uma função nativa. Aplique [a migração SQL](db/001_account_state.sql) primeiro numa branch de testes e só depois na branch pretendida. Configure `DATABASE_URL` como segredo **somente de servidor** e `NEON_AUTH_BASE_URL` no mesmo ambiente; apenas `VITE_NEON_AUTH_URL` é público. As três variáveis devem apontar para a mesma branch Neon. Autorize as origens exatas da aplicação no Neon Auth. Nunca publique `.env.local` ou uma URL de banco com prefixo `VITE_`.

### Verificações

```sh
npm test
npm run build
npm run test:e2e
```

Os testes de navegador usam `/usr/bin/chromium` quando presente. Em outra máquina, defina `CHROMIUM_PATH` ou instale o navegador gerenciado com `npx playwright install chromium` (em Linux, pode ser necessário `--with-deps`). Os testes cobrem os três módulos, registros, persistência, exportação, exclusão, layout móvel, WebGL, controles 3D e recuperação de cronômetros. O GitHub Actions executa build, testes de regras e de navegador.

### Dados e limitações

Explore com **dados fictícios**. As cópias locais ficam no `localStorage`, sem criptografia fornecida pelo app. Limpar os dados do navegador remove essas cópias. Somente registros explicitamente salvos na conta têm uma cópia no Neon. As exportações contêm o que foi registrado e precisam ser guardadas com cuidado.

No modo local, não há backup automático. Ao entrar, o espaço da conta começa com sua própria cópia local. Use **Carregar da conta** para recuperar um backup em outro dispositivo e **Salvar na conta** para gravar mudanças. A gravação é manual, não uma sincronização em tempo real. Se a revisão divergir, exporte a cópia local antes de carregar a versão do servidor. Apagar dados pelo histórico limpa apenas a cópia do navegador; para substituir o backup por uma cópia vazia, grave essa versão na conta. Não há exclusão da identidade nesta entrega.

O cadastro/login usa a configuração existente do Neon. O ambiente inicial usa SMTP compartilhado e não exige verificação de email. Recuperação de senha, remetente próprio, política de retenção e revisão de proteção de dados ainda precisam ser concluídos antes de uso com dados reais. A tela `/auth/reset-password` informa esse limite; ela não envia emails nem redefine senhas. Navegadores que bloqueiam cookies de terceiros podem impedir a sessão entre a aplicação e o domínio Neon; ainda não há proxy de autenticação para esse caso.

Medicamentos são registros de prescrições externas; não há cálculo de dose, prescrição ou lembretes nesta versão. Mamadas e sono podem ser registrados manualmente ou com cronômetro. Os tempos usam o relógio do dispositivo; alterar esse relógio pode afetar a contagem. O protótipo é de uso em uma aba, sem coordenação entre abas simultâneas. Não há diagnóstico, avaliação de implantação, cálculo de probabilidade de gravidez ou transições automáticas.

A biblioteca diária/semanal, agenda com notificações, modelos anatômicos por fase, múltiplas crianças e compartilhamento com cuidadores são próximos marcos, não funcionalidades prontas. O conteúdo atual é introdutório e precisa de revisão médica e referências antes de uso real. As fontes tipográficas são carregadas do Google Fonts; a interface usa fontes locais de fallback quando offline. Não há funcionamento offline completo/PWA nesta entrega.

O histórico de exames considera apenas o ciclo em foco. Registros anteriores à versão 0.5 são preservados em “Histórico anterior”; a paciente pode editá-los e escolher o ciclo correto. Medidas são transcritas pela paciente e não alteram a anatomia 3D. Listas vazias de folículos significam medidas não informadas, não ausência de folículos. O app não identifica um mesmo folículo entre exames nem classifica os valores como adequados/inadequados. O conteúdo D0 em diante é de organização e acolhimento, não um cronograma biológico individual ou previsão de gravidez. Registrar em um dia anterior usa a data selecionada.

Custos são armazenados em centavos inteiros e somam apenas valores informados. Não há cálculo de reembolso, parcelamento ou conversão de moedas. O valor deve representar o gasto daquele registro; não repita o preço de uma compra em cada administração do medicamento. O cronômetro cria um registro sem valor, que pode ser editado depois.

## Documentação

- [Arquitetura e decisões](docs/architecture.md)
- [Escopo e evolução](docs/product.md)
- [Produção 3D](docs/3d.md)

Código reservado à titular do repositório; nenhuma licença de distribuição aberta foi definida nesta entrega.
