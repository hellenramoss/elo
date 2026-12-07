# Produto e próximos marcos

**Nome de trabalho:** Elo. Validação marcária pendente por decisão da titular.

**Público inicial:** paciente, independente da clínica. A participação de clínicas será opcional no futuro.

## Três frentes

1. **Antes da gravidez:** preparação e tratamento de FIV com caminhos diferentes: coleta, congelamento, transferência de embrião congelado, pausas e novas tentativas. Exames de folículos/endométrio, medicações prescritas, diário e espera pelo beta.
2. **Gravidez:** experiência de desenvolvimento diário/semanal, modelos por fase, curiosidades e mudanças no corpo; exames, consultas e registros pessoais.
3. **Após o nascimento:** registros rápidos de mamadas (por mama, ordenha e fórmula), fraldas, sono, medicamentos, banho, choro e crescimento; marcos, vacinas e consultas. Incluir recuperação e bem-estar no pós-parto.

## Entregas

### 0.1 — executável neste repositório

Navegação, diário manual, datas, histórico local e primeira experiência 3D esquemática. Serve para avaliar linguagem visual e interações com dados fictícios.

### Próximo marco — núcleo visual e conteúdo

- Revisão clínica do roteiro visual de útero, endométrio, ovários e embrião.
- Substituir formas geométricas por arquivos anatômicos GLB próprios/licenciados.
- Biblioteca de conteúdos por fase, dia e semana com fontes e responsável pela revisão.
- Planejar transições, resultado negativo, perda gestacional e pausa de notificações com linguagem acolhedora.
- Ensaios de usabilidade no celular, inclusive exploração 3D com uma mão.

### Acompanhamento FIV — implementado na 0.4

- Formulário de ultrassom: endométrio em mm, folículos do ovário esquerdo e direito, com validação de vírgulas decimais e separação por ponto e vírgula.
- Histórico de medidas e gráfico do endométrio; não há avaliação de adequação, ligação de folículos entre exames ou deformação dos modelos a partir do laudo.
- Navegação D0 em diante após transferência, com textos de acolhimento e organização. A idade do embrião permanece separada da contagem dos dias.
- Data do beta informada pela clínica, com contagem de dias; sem agendamento de notificações ou interpretação de resultado.
- Sintomas com data, intensidade e nota, incluindo registro retroativo no dia selecionado.
- Edição de registros das três fases, preservando a identidade do registro e os campos estruturados de rotina do bebê.

### Ciclos e despesas — implementado na 0.5

- Tentativas separadas com nome, início/fim, situação, resultado informado e notas. Etapa, transferência, idade do embrião e beta são próprios de cada ciclo.
- Histórico e painéis de FIV filtrados pelo ciclo em foco; edição permite mover um registro entre ciclos.
- Valor opcional em qualquer registro nas três fases, despesas avulsas, totais por categoria, ciclo/fase e total de FIV, exportação CSV. Vazio significa não informado; zero é explícito.
- Migração preserva registros antigos em “Histórico anterior”, sem presumir tentativa ou custo. Resultado positivo informado não muda a fase automaticamente.

Conteúdo clínico e modelos anatômicos detalhados continuam pendentes de produção e revisão.

### Rotina e continuidade

Implementado na versão 0.2: campos estruturados de alimentação, fralda e sono; cronômetro único persistente com pausa/retomada; resumo dos registros iniciados no dia; destaque e isolamento de estruturas no 3D. O histórico da versão 0.1 é preservado.

- Visualização cronológica entre ciclos, anexos de exames e agenda com notificações.
- Expandir os campos estruturados para outros eventos (dose prescrita/administrada, intensidade de sintomas, medidas e exames) e editar registros existentes.
- Histórico individual por criança; gêmeos e compartilhamento com cuidadores.
- Evoluir contas e backup manual para sincronização, após desenho de proteção de dados.

### Integração opcional com clínicas

- Convites, consentimento específico e revogável, autorização por função e auditoria.
- Protocolos enviados pela equipe e identificação clara da origem das informações.
- Compartilhamento de registros selecionados pela paciente.

## Critério de qualidade do 3D

O 3D é parte central do produto. A primeira versão clínica deve permitir reconhecer e explorar estruturas, compreender uma fase e distinguir a ilustração dos dados pessoais. Detalhamento visual não deve sugerir certeza sobre eventos biológicos que não foram observados.
