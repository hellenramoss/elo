import { it, expect } from "vitest";
import { initialStore, readStore, type RecordEntry } from "./domain";
import {
  changeCycle,
  saveCycle,
  makeCycle,
  updateSettings,
  entriesForCycle,
  mergeLocalRecords,
} from "./cycles";
import { snapshotSchema } from "./snapshot";
const entry: RecordEntry = {
  id: "one",
  phase: "pre",
  kind: "Exame",
  date: "2026-12-07",
  time: "12:00",
  detail: "Histórico fictício",
  note: "",
  createdAt: "2026-12-07T12:00:00Z",
};
it("migrates legacy snapshots without guessing attempts or amounts", () => {
  const legacy = {
    ...initialStore(),
    version: 2,
    entries: [entry, { ...entry, id: "baby", phase: "baby", kind: "Banho" }],
  };
  const migrated = readStore(JSON.stringify(legacy));
  expect(migrated.version).toBe(3);
  expect(migrated.cycles[0].name).toBe("Histórico anterior");
  expect(migrated.entries[0]).toEqual({
    ...entry,
    cycleId: migrated.activeCycleId,
  });
  expect(migrated.entries[1]).toEqual(legacy.entries[1]);
  expect(migrated.entries[0].costCents).toBeUndefined();
  expect(snapshotSchema.parse(legacy)).toEqual(migrated);
});
it("keeps transfer, embryo age and beta dates independent for each cycle", () => {
  let state = initialStore();
  const first = state.activeCycleId;
  state = updateSettings(state, {
    ...state.settings,
    stage: "waiting",
    reference: "2026-12-04",
    embryoDay: 3,
    betaDate: "2026-12-14",
  });
  state = saveCycle(state, {
    ...makeCycle("second", "Tentativa 2"),
    outcome: "positive",
  });
  expect(state.settings.phase).toBe("pre");
  expect(state.settings.reference).toBe("");
  expect(state.settings.betaDate).toBe("");
  state = updateSettings(state, {
    ...state.settings,
    stage: "stimulation",
    reference: "2026-12-07",
  });
  state = changeCycle(state, first);
  expect(state.settings.reference).toBe("2026-12-04");
  expect(state.settings.embryoDay).toBe(3);
  expect(state.settings.betaDate).toBe("2026-12-14");
  expect(readStore(JSON.stringify(state))).toEqual(state);
  expect(snapshotSchema.safeParse(state).success).toBe(true);
  state = changeCycle(state, "second");
  expect(state.settings.stage).toBe("stimulation");
  expect(state.settings.betaDate).toBe("");
});
it("rejects cross-cycle corruption and recovers orphaned local entries", () => {
  const state = {
    ...initialStore(),
    entries: [{ ...entry, cycleId: "missing", costCents: 0 }],
  };
  expect(snapshotSchema.safeParse(state).success).toBe(false);
  const restored = readStore(JSON.stringify(state));
  expect(restored.entries[0].costCents).toBe(0);
  expect(
    restored.cycles.find((c) => c.id === restored.entries[0].cycleId)?.name,
  ).toBe("Registros recuperados");
  expect(snapshotSchema.safeParse(restored).success).toBe(true);
  expect(
    snapshotSchema.safeParse({
      ...initialStore(),
      settings: { ...initialStore().settings, reference: "2026-12-01" },
    }).success,
  ).toBe(false);
});
it("imports guest cycles separately and deduplicates repeated imports", () => {
  const account = initialStore();
  const guest = {
    ...initialStore(),
    entries: [{ ...entry, cycleId: account.activeCycleId, costCents: 3000 }],
  };
  const merged = mergeLocalRecords(account, guest);
  expect(merged.activeCycleId).toBe(account.activeCycleId);
  expect(entriesForCycle(merged.entries, account.activeCycleId)).toHaveLength(
    0,
  );
  expect(
    entriesForCycle(merged.entries, `local-${account.activeCycleId}`),
  ).toHaveLength(1);
  expect(mergeLocalRecords(merged, guest)).toEqual(merged);
  expect(snapshotSchema.safeParse(merged).success).toBe(true);
});
