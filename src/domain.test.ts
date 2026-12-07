import { describe, expect, it } from "vitest";
import {
  daysBetween,
  initialStore,
  isDate,
  journeyLabel,
  readStore,
} from "./domain";
describe("Calendar day calculations", () => {
  it("does not drift at daylight saving transitions", () => {
    expect(daysBetween("2026-03-28", "2026-03-30")).toBe(2);
    expect(daysBetween("2026-10-24", "2026-10-26")).toBe(2);
  });
  it("rejects impossible dates and distinguishes a missing date from day zero", () => {
    expect(isDate("2026-02-30")).toBe(false);
    expect(daysBetween("", "2026-12-07")).toBe(null);
    expect(daysBetween("2026-12-07", "2026-12-07")).toBe(0);
  });
  it("counts days after transfer without treating embryo age as days since transfer", () => {
    const settings = {
      ...initialStore().settings,
      stage: "waiting" as const,
      reference: "2026-12-04",
      embryoDay: 5 as const,
    };
    expect(journeyLabel(settings, "2026-12-07")).toBe(
      "D3 após a transferência · embrião D5",
    );
    expect(settings.phase).toBe("pre");
  });
  it("preserves gestational weeks and handles future reference dates explicitly", () => {
    const settings = {
      ...initialStore().settings,
      phase: "pregnancy" as const,
      pregnancyReference: "2026-10-01",
    };
    expect(journeyLabel(settings, "2026-12-07")).toBe("9 semanas e 4 dias");
    expect(journeyLabel(settings, "2026-09-01")).toBe(
      "Confira a data de referência",
    );
  });
});
describe("Local data recovery", () => {
  it("recovers from invalid JSON or unknown versions", () => {
    expect(readStore("{bad")).toEqual(initialStore());
    expect(
      readStore(JSON.stringify({ ...initialStore(), version: 999 })),
    ).toEqual(initialStore());
  });
  it("filters malformed entries without discarding valid ones", () => {
    const valid = {
      id: "test",
      phase: "baby",
      kind: "Mamada",
      date: "2026-12-07",
      time: "12:00",
      detail: "Teste",
      note: "",
      createdAt: "2026-12-07T12:00:00Z",
    };
    expect(
      readStore(
        JSON.stringify({
          ...initialStore(),
          entries: [valid, { ...valid, phase: "unknown" }, null],
        }),
      ).entries,
    ).toEqual([valid]);
  });
});
