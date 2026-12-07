import type { RecordEntry } from "./domain.js";
export const MAX_COST_CENTS = 1_000_000_000;
export function validCost(value: unknown): value is number {
  return (
    typeof value === "number" &&
    Number.isSafeInteger(value) &&
    value >= 0 &&
    value <= MAX_COST_CENTS
  );
}
export function parseMoney(value: string): number | undefined {
  let v = value.trim().replace(/^R\$\s*/i, "");
  if (!v) return undefined;
  if (/^\d{1,3}(\.\d{3})+(,\d{1,2})?$/.test(v)) v = v.replace(/\./g, "");
  if (!/^\d+(?:[.,]\d{1,2})?$/.test(v))
    throw new Error(
      "Informe o valor em reais, com até duas casas decimais. Ex.: 1.234,56.",
    );
  const [whole, fraction = ""] = v.replace(",", ".").split(".");
  const cents = Number(whole) * 100 + Number(fraction.padEnd(2, "0"));
  if (!validCost(cents))
    throw new Error(
      "Use um valor entre R$ 0,00 e R$ 10.000.000,00 por registro.",
    );
  return cents;
}
export function money(cents: number): string {
  return (cents / 100).toLocaleString("pt-BR", {
    style: "currency",
    currency: "BRL",
  });
}
export function moneyInput(cents: number | undefined): string {
  return cents === undefined
    ? ""
    : `${Math.floor(cents / 100)},${String(cents % 100).padStart(2, "0")}`;
}
export function sumCosts(entries: RecordEntry[]): number {
  return entries.reduce(
    (total, e) => total + (validCost(e.costCents) ? e.costCents : 0),
    0,
  );
}
export function expensesCsv(
  entries: RecordEntry[],
  cycleNames: Map<string, string>,
): string {
  const quote = (s: string) =>
    `"${(/^[\s]*[=+\-@]/.test(s) ? "'" : "") + s.replace(/"/g, '""')}"`;
  const rows = [
    ["Data", "Horário", "Fase", "Ciclo", "Tipo", "Descrição", "Valor (BRL)"],
    ...entries
      .filter((e) => e.costCents !== undefined)
      .map((e) => [
        e.date,
        e.time,
        e.phase,
        e.cycleId ? (cycleNames.get(e.cycleId) ?? "") : "",
        e.kind,
        e.detail,
        moneyInput(e.costCents),
      ]),
  ];
  return "\uFEFF" + rows.map((row) => row.map(quote).join(";")).join("\r\n");
}
