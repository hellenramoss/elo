import type { RecordEntry } from "./domain.js";

export type BreastSide = "left" | "right" | "both";
export type CareDetails =
  | {
      type: "feeding";
      method: "breast";
      side: BreastSide;
      durationSeconds: number;
    }
  | { type: "feeding"; method: "expressed" | "formula"; volumeMl: number }
  | { type: "diaper"; contents: "wet" | "dirty" | "both" }
  | { type: "sleep"; durationSeconds: number };
export type CareTimer = {
  id: string;
  kind: "Mamada" | "Sono";
  side: "left" | "right";
  startedAt: string;
  runningSince: string | null;
  elapsedMs: number;
};
const positive = (value: unknown): value is number =>
  typeof value === "number" && Number.isFinite(value) && value > 0;
export function validCareDetails(value: unknown): value is CareDetails {
  if (!value || typeof value !== "object") return false;
  const v = value as Record<string, unknown>;
  if (v.type === "feeding")
    return v.method === "breast"
      ? ["left", "right", "both"].includes(String(v.side)) &&
          positive(v.durationSeconds)
      : ["expressed", "formula"].includes(String(v.method)) &&
          positive(v.volumeMl);
  if (v.type === "diaper")
    return ["wet", "dirty", "both"].includes(String(v.contents));
  return v.type === "sleep" && positive(v.durationSeconds);
}
export function validTimer(value: unknown): value is CareTimer {
  if (!value || typeof value !== "object") return false;
  const v = value as CareTimer;
  return (
    typeof v.id === "string" &&
    ["Mamada", "Sono"].includes(v.kind) &&
    ["left", "right"].includes(v.side) &&
    typeof v.startedAt === "string" &&
    Number.isFinite(Date.parse(v.startedAt)) &&
    (v.runningSince === null ||
      (typeof v.runningSince === "string" &&
        Number.isFinite(Date.parse(v.runningSince)))) &&
    typeof v.elapsedMs === "number" &&
    Number.isFinite(v.elapsedMs) &&
    v.elapsedMs >= 0
  );
}
export function elapsed(timer: CareTimer, now = Date.now()): number {
  return (
    timer.elapsedMs +
    (timer.runningSince ? Math.max(0, now - Date.parse(timer.runningSince)) : 0)
  );
}
export function toggleTimer(timer: CareTimer, now = Date.now()): CareTimer {
  return timer.runningSince
    ? { ...timer, elapsedMs: elapsed(timer, now), runningSince: null }
    : { ...timer, runningSince: new Date(now).toISOString() };
}
export function durationLabel(seconds: number): string {
  const total = Math.max(0, Math.floor(seconds));
  const hours = Math.floor(total / 3600),
    minutes = Math.floor((total % 3600) / 60),
    secs = total % 60;
  return `${hours ? `${hours}:` : ""}${String(minutes).padStart(2, "0")}:${String(secs).padStart(2, "0")}`;
}
export const sides: Record<BreastSide, string> = {
  left: "Mama esquerda",
  right: "Mama direita",
  both: "Ambas as mamas",
};
export const diaperLabels = { wet: "Xixi", dirty: "Cocô", both: "Xixi e cocô" };
export function careSummary(details: CareDetails): string {
  switch (details.type) {
    case "feeding":
      return details.method === "breast"
        ? `${sides[details.side]} · ${durationLabel(details.durationSeconds)}`
        : `${details.method === "formula" ? "Fórmula" : "Leite ordenhado"} · ${details.volumeMl} ml`;
    case "diaper":
      return diaperLabels[details.contents];
    case "sleep":
      return `Sono · ${durationLabel(details.durationSeconds)}`;
  }
}
export function timerRecord(
  timer: CareTimer,
  now = Date.now(),
): RecordEntry | null {
  const durationSeconds = Math.floor(elapsed(timer, now) / 1000);
  if (durationSeconds <= 0) return null;
  const start = new Date(timer.startedAt);
  const date = `${start.getFullYear()}-${String(start.getMonth() + 1).padStart(2, "0")}-${String(start.getDate()).padStart(2, "0")}`;
  const care: CareDetails =
    timer.kind === "Sono"
      ? { type: "sleep", durationSeconds }
      : {
          type: "feeding",
          method: "breast",
          side: timer.side,
          durationSeconds,
        };
  return {
    id: timer.id,
    phase: "baby",
    kind: timer.kind,
    date,
    time: start.toTimeString().slice(0, 5),
    detail: careSummary(care),
    note: "",
    createdAt: new Date(now).toISOString(),
    care,
  };
}
export function dailyCare(entries: RecordEntry[], date: string) {
  const items = entries.filter((e) => e.phase === "baby" && e.date === date);
  return {
    feeds: items.filter((e) => e.kind === "Mamada").length,
    diapers: items.filter((e) => e.kind === "Fralda").length,
    sleepSeconds: items.reduce(
      (sum, e) => sum + (e.care?.type === "sleep" ? e.care.durationSeconds : 0),
      0,
    ),
  };
}
