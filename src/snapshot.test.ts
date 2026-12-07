import { it, expect } from "vitest";
import { snapshotSchema } from "./snapshot";
import { initialStore } from "./domain";
it("accepts current snapshots and rejects malformed or mixed care records", () => {
  expect(snapshotSchema.safeParse(initialStore()).success).toBe(true);
  expect(
    snapshotSchema.safeParse({
      ...initialStore(),
      settings: { ...initialStore().settings, birthDate: "2026-02-30" },
    }).success,
  ).toBe(false);
  const record = {
    id: "test",
    phase: "pre",
    kind: "Exame",
    date: "2026-12-07",
    time: "12:00",
    detail: "Teste",
    note: "",
    createdAt: "2026-12-07T12:00:00Z",
    care: { type: "sleep", durationSeconds: 60 },
  };
  expect(
    snapshotSchema.safeParse({ ...initialStore(), entries: [record] }).success,
  ).toBe(false);
});
