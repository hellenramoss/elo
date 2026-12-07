import { z } from "zod";
const measurement = z.number().finite().nonnegative();
export const fertilitySchema = z.union([
  z
    .object({
      type: z.literal("ultrasound"),
      endometriumMm: measurement.optional(),
      leftFolliclesMm: z.array(z.number().finite().positive()).max(100),
      rightFolliclesMm: z.array(z.number().finite().positive()).max(100),
    })
    .refine(
      (e) =>
        e.endometriumMm !== undefined ||
        e.leftFolliclesMm.length > 0 ||
        e.rightFolliclesMm.length > 0,
    ),
  z.object({
    type: z.literal("symptom"),
    severity: z.enum(["mild", "moderate", "severe"]),
  }),
]);
export type FertilityDetails = z.infer<typeof fertilitySchema>;
export const severityLabels = {
  mild: "Leve",
  moderate: "Moderada",
  severe: "Intensa",
};
export function parseFollicles(value: string): number[] {
  if (!value.trim()) return [];
  const parts = value.trim().split(/[;\n]+/);
  if (parts.some((p) => !/^\d+(?:[.,]\d+)?$/.test(p.trim())))
    throw new Error(
      "Separe as medidas com ponto e vírgula. Ex.: 12,5; 14; 16.",
    );
  const numbers = parts.map((p) => Number(p.trim().replace(",", ".")));
  if (
    numbers.some((n) => !Number.isFinite(n) || n <= 0) ||
    numbers.length > 100
  )
    throw new Error("Use até 100 medidas positivas por ovário.");
  return numbers;
}
export function mm(value: number) {
  return `${value.toLocaleString("pt-BR", { maximumFractionDigits: 2 })} mm`;
}
export function fertilitySummary(data: FertilityDetails): string {
  if (data.type === "symptom")
    return `Intensidade ${severityLabels[data.severity].toLocaleLowerCase("pt-BR")}`;
  return [
    data.endometriumMm !== undefined
      ? `Endométrio ${mm(data.endometriumMm)}`
      : "",
    data.leftFolliclesMm.length
      ? `OE: ${data.leftFolliclesMm.length} medidas`
      : "",
    data.rightFolliclesMm.length
      ? `OD: ${data.rightFolliclesMm.length} medidas`
      : "",
  ]
    .filter(Boolean)
    .join(" · ");
}
export const waitingContent = [
  [
    "O início de uma nova etapa.",
    "Guarde a data da transferência, o estágio do embrião e as orientações recebidas. Você pode voltar a elas quando precisar.",
  ],
  [
    "Como você está hoje?",
    "Seu diário é um espaço para registrar sensações, dúvidas ou simplesmente dizer como foi seu dia. Não é necessário sentir algo para escrever.",
  ],
  [
    "Seu tratamento, organizado.",
    "Confira as orientações e prescrições da equipe. O Elo organiza seus registros, mas não altera doses ou horários.",
  ],
  [
    "Uma sensação não é uma resposta.",
    "Sintomas e ausência de sintomas não confirmam implantação ou gravidez. Medicações também podem causar sensações.",
  ],
  [
    "Dúvidas merecem espaço.",
    "Anote o que gostaria de conversar com a equipe. Ter as perguntas por escrito pode ajudar na próxima consulta.",
  ],
  [
    "Um dia de cada vez.",
    "Você pode registrar o humor junto das sensações físicas. Nem todos os dias precisam ser iguais.",
  ],
  [
    "Olhe para a sua rotina.",
    "Revisite seus registros se isso ajudar. Se acompanhar tudo aumentar a ansiedade, você pode fazer uma pausa.",
  ],
  [
    "A espera também tem cuidado.",
    "A data do beta deve seguir a orientação da clínica. O aplicativo não prevê o resultado a partir do calendário.",
  ],
  [
    "Você escolhe o que guardar.",
    "Um registro pode ser curto. Use este espaço para o que for útil para você, sem obrigação de preencher todos os campos.",
  ],
  [
    "Uma conversa pode ajudar.",
    "Organize as dúvidas para a equipe e escolha com quem gostaria de compartilhar este momento.",
  ],
  [
    "Seu diário, sem comparações.",
    "Experiências de outras pessoas não determinam o seu resultado. Seus registros servem para descrever o que você viveu.",
  ],
  [
    "As orientações por perto.",
    "Confira a data e as instruções do exame com a clínica. Não mude a medicação com base em sensações ou testes por conta própria.",
  ],
  [
    "O próximo passo tem seu tempo.",
    "Se houver uma nova orientação ou mudança na data do exame, atualize sua jornada. O calendário pode ser ajustado.",
  ],
  [
    "Espaço para o que você sente.",
    "Não é preciso transformar cada sensação em uma conclusão. Registre o que desejar e procure a equipe para esclarecer dúvidas.",
  ],
  [
    "Siga a data combinada.",
    "O resultado deve ser avaliado com a equipe. A passagem para o acompanhamento da gravidez nunca acontece automaticamente no Elo.",
  ],
] as const;
export function waitContent(day: number) {
  return waitingContent[
    Math.min(Math.max(Math.floor(day), 0), waitingContent.length - 1)
  ];
}
