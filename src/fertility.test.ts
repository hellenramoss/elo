import { describe, expect, it } from "vitest";
import { fertilitySchema, parseFollicles, waitContent } from "./fertility";
import { initialStore, readStore } from "./domain";
import { updateSettings } from "./cycles";
import { snapshotSchema } from "./snapshot";
const base = {
  id: "scan-1",
  cycleId: "cycle-initial",
  phase: "pre",
  kind: "Exame",
  date: "2026-12-07",
  time: "12:00",
  detail: "Laudo registrado",
  note: "",
  createdAt: "2026-12-07T12:00:00Z",
};
describe("Fertility records", () => {
  it("preserves decimal commas without confusing them with separators", () => {
    expect(parseFollicles("12,5; 14;\n16.2")).toEqual([12.5, 14, 16.2]);
    expect(parseFollicles("")).toEqual([]);
    expect(() => parseFollicles("12, 14")).toThrow();
    expect(() => parseFollicles("-2; 3")).toThrow();
    expect(() => parseFollicles("0")).toThrow();
  });
  it("requires at least one measured value and retains zero rather than treating it as missing", () => {
    expect(
      fertilitySchema.safeParse({
        type: "ultrasound",
        leftFolliclesMm: [],
        rightFolliclesMm: [],
      }).success,
    ).toBe(false);
    expect(
      fertilitySchema.safeParse({
        type: "ultrasound",
        endometriumMm: 0,
        leftFolliclesMm: [],
        rightFolliclesMm: [],
      }).success,
    ).toBe(true);
  });
  it("keeps structured exams and beta dates through storage and API validation", () => {
    const state = {
      ...updateSettings(initialStore(), {
        ...initialStore().settings,
        betaDate: "2026-12-14",
      }),
      entries: [
        {
          ...base,
          fertility: {
            type: "ultrasound",
            endometriumMm: 8.2,
            leftFolliclesMm: [12.5, 14],
            rightFolliclesMm: [],
          },
        },
      ],
    };
    expect(readStore(JSON.stringify(state))).toEqual(state);
    expect(snapshotSchema.safeParse(state).success).toBe(true);
  });
  it("keeps legacy text and rejects incompatible structured data", () => {
    const state = {
      ...initialStore(),
      entries: [{ ...base, fertility: { type: "symptom", severity: "mild" } }],
    };
    expect(readStore(JSON.stringify(state)).entries).toEqual([base]);
    expect(snapshotSchema.safeParse(state).success).toBe(false);
    const old = { ...initialStore(), settings: { ...initialStore().settings } };
    delete old.settings.betaDate;
    expect(snapshotSchema.safeParse(old).success).toBe(true);
    expect(readStore(JSON.stringify(old)).entries).toEqual([]);
  });
  it("provides supportive content beyond the initial window without inferring pregnancy", () => {
    expect(waitContent(40)).toEqual(waitContent(14));
    expect(waitContent(-2)).toEqual(waitContent(0));
    expect(waitContent(14)[1]).toContain("nunca acontece automaticamente");
  });
});
