import { describe, expect, it } from "vitest";
import {
  dailyCare,
  elapsed,
  timerRecord,
  toggleTimer,
  validCareDetails,
  type CareTimer,
} from "./care";
import { initialStore, readStore } from "./domain";
const start = Date.parse("2026-12-07T12:00:00Z");
const timer: CareTimer = {
  id: "timer-1",
  kind: "Mamada",
  side: "left",
  startedAt: new Date(start).toISOString(),
  runningSince: new Date(start).toISOString(),
  elapsedMs: 0,
};
describe("Care timers", () => {
  it("accounts for suspended pages and excludes paused intervals", () => {
    const paused = toggleTimer(timer, start + 90000);
    expect(elapsed(paused, start + 3600000)).toBe(90000);
    const resumed = toggleTimer(paused, start + 3600000);
    expect(elapsed(resumed, start + 3630000)).toBe(120000);
    expect(timerRecord(resumed, start + 3630000)?.care).toEqual({
      type: "feeding",
      method: "breast",
      side: "left",
      durationSeconds: 120,
    });
  });
  it("survives serialization and prevents negative elapsed time when the clock moves backwards", () => {
    const store = { ...initialStore(), activeTimer: timer };
    expect(readStore(JSON.stringify(store)).activeTimer).toEqual(timer);
    expect(elapsed(timer, start - 10000)).toBe(0);
    expect(timerRecord(timer, start)).toBe(null);
  });
  it("keeps the start date for a sleep crossing midnight", () => {
    const stamp = new Date(2026, 11, 7, 23, 55).getTime();
    const sleep: CareTimer = {
      ...timer,
      kind: "Sono",
      startedAt: new Date(stamp).toISOString(),
      runningSince: new Date(stamp).toISOString(),
    };
    const entry = timerRecord(sleep, stamp + 600000)!;
    expect(entry.date).toBe("2026-12-07");
    expect(dailyCare([entry], "2026-12-07").sleepSeconds).toBe(600);
    expect(dailyCare([entry], "2026-12-08").sleepSeconds).toBe(0);
  });
});
describe("Care storage migration", () => {
  it("upgrades version 1 without losing manual records", () => {
    const legacy = {
      ...initialStore(),
      version: 1,
      entries: [
        {
          id: "old",
          phase: "baby",
          kind: "Sono",
          date: "2026-12-07",
          time: "12:00",
          detail: "Uma hora",
          note: "",
          createdAt: "2026-12-07T12:00:00Z",
        },
      ],
    };
    const migrated = readStore(JSON.stringify(legacy));
    expect(migrated.version).toBe(3);
    expect(migrated.entries).toEqual(legacy.entries);
    expect(migrated.activeTimer).toBe(null);
    expect(dailyCare(migrated.entries, "2026-12-07").sleepSeconds).toBe(0);
  });
  it("rejects malformed timer and structured values while retaining the textual record", () => {
    expect(
      validCareDetails({ type: "feeding", method: "formula", volumeMl: -1 }),
    ).toBe(false);
    expect(validCareDetails({ type: "sleep", durationSeconds: NaN })).toBe(
      false,
    );
    const entry = timerRecord(timer, start + 60000)!;
    const store = {
      ...initialStore(),
      activeTimer: { ...timer, elapsedMs: -1 },
      entries: [{ ...entry, care: { type: "sleep", durationSeconds: 600 } }],
    };
    const parsed = readStore(JSON.stringify(store));
    expect(parsed.activeTimer).toBe(null);
    expect(parsed.entries[0].detail).toBe(entry.detail);
    expect(parsed.entries[0].care).toBeUndefined();
  });
});
