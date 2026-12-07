import { it, expect } from "vitest";
import { parseMoney, moneyInput, sumCosts, expensesCsv } from "./money";
import type { RecordEntry } from "./domain";
const base: RecordEntry = {
  id: "one",
  phase: "pre",
  cycleId: "first",
  kind: "Despesa",
  date: "2026-12-07",
  time: "12:00",
  detail: "=fórmula fictícia",
  note: "",
  createdAt: "2026-12-07T12:00:00Z",
};
it("parses Brazilian amounts exactly and distinguishes absent from zero", () => {
  expect(parseMoney("")).toBeUndefined();
  expect(parseMoney("0")).toBe(0);
  expect(parseMoney("R$ 1.234,56")).toBe(123456);
  expect(parseMoney("1.234")).toBe(123400);
  expect(parseMoney("12.50")).toBe(1250);
  expect(moneyInput(undefined)).toBe("");
  expect(moneyInput(0)).toBe("0,00");
  expect(parseMoney(moneyInput(99999999))).toBe(99999999);
  for (const input of ["-1", "1,234", "1e3", "Infinity", "10000000,01"])
    expect(() => parseMoney(input)).toThrow();
  expect(
    sumCosts([
      { ...base, costCents: parseMoney("0,10") },
      { ...base, costCents: parseMoney("0,20") },
      base,
    ]),
  ).toBe(30);
});
it("exports informed amounts including zero, with quoted fields and formula protection", () => {
  const csv = expensesCsv(
    [
      { ...base, costCents: 123456 },
      { ...base, costCents: 0 },
      { ...base, detail: "Não informado" },
    ],
    new Map([["first", 'Ciclo "1"']]),
  );
  expect(csv.charCodeAt(0)).toBe(0xfeff);
  expect(csv.split("\r\n")).toHaveLength(3);
  expect(csv).toContain('"1234,56"');
  expect(csv).toContain('"0,00"');
  expect(csv).toContain('"\'=fórmula fictícia"');
  expect(csv).toContain('"Ciclo ""1"""');
  expect(csv).not.toContain("Não informado");
});
