import { z } from "zod";
import type { RecordEntry, Settings, Store } from "./domain.js";
const date = z
  .string()
  .refine(
    (v) =>
      v === "" ||
      (/^\d{4}-\d{2}-\d{2}$/.test(v) &&
        Number.isFinite(Date.parse(v + "T12:00:00Z")) &&
        new Date(v + "T12:00:00Z").toISOString().slice(0, 10) === v),
  );
export const treatmentSchema = z.object({
  stage: z.enum([
    "preparation",
    "stimulation",
    "endometrium",
    "transfer",
    "waiting",
  ]),
  reference: date,
  embryoDay: z.union([z.literal(3), z.literal(5), z.literal(6)]),
  betaDate: date.optional(),
});
export const cycleSchema = z
  .object({
    id: z.string().min(1).max(100),
    name: z.string().trim().min(1).max(80),
    startDate: date,
    endDate: date,
    status: z.enum(["active", "paused", "completed", "cancelled"]),
    outcome: z.enum(["not_recorded", "positive", "negative", "inconclusive"]),
    notes: z.string().max(1000),
    treatment: treatmentSchema,
  })
  .refine((c) => !c.startDate || !c.endDate || c.endDate >= c.startDate, {
    message: "A data final deve ser igual ou posterior à inicial.",
  });
export type TreatmentCycle = z.infer<typeof cycleSchema>;
export const INITIAL_CYCLE_ID = "cycle-initial";
export const statusLabels = {
  active: "Em acompanhamento",
  paused: "Pausado",
  completed: "Concluído",
  cancelled: "Cancelado",
};
export const outcomeLabels = {
  not_recorded: "Não informado",
  positive: "Beta positivo informado",
  negative: "Beta negativo informado",
  inconclusive: "Outro / inconclusivo",
};
export function treatmentFrom(settings: Settings): TreatmentCycle["treatment"] {
  return {
    stage: settings.stage,
    reference: settings.reference,
    embryoDay: settings.embryoDay,
    ...(settings.betaDate !== undefined ? { betaDate: settings.betaDate } : {}),
  };
}
export function makeCycle(
  id: string,
  name: string,
  treatment: TreatmentCycle["treatment"] = {
    stage: "preparation",
    reference: "",
    embryoDay: 5,
    betaDate: "",
  },
): TreatmentCycle {
  return {
    id,
    name,
    startDate: "",
    endDate: "",
    status: "active",
    outcome: "not_recorded",
    notes: "",
    treatment,
  };
}
export function changeCycle(store: Store, id: string): Store {
  const cycle = store.cycles.find((c) => c.id === id);
  if (!cycle) return store;
  return {
    ...store,
    activeCycleId: id,
    settings: {
      ...store.settings,
      ...cycle.treatment,
      betaDate: cycle.treatment.betaDate,
      phase: "pre",
    },
  };
}
export function updateSettings(store: Store, settings: Settings): Store {
  return {
    ...store,
    settings,
    cycles: store.cycles.map((c) =>
      c.id === store.activeCycleId
        ? { ...c, treatment: treatmentFrom(settings) }
        : c,
    ),
  };
}
export function saveCycle(store: Store, cycle: TreatmentCycle): Store {
  const found = store.cycles.some((c) => c.id === cycle.id);
  const next = {
    ...store,
    cycles: found
      ? store.cycles.map((c) => (c.id === cycle.id ? cycle : c))
      : [...store.cycles, cycle],
  };
  return changeCycle(next, cycle.id);
}
export function entriesForCycle(entries: RecordEntry[], id: string) {
  return entries.filter((e) => e.phase === "pre" && e.cycleId === id);
}
export function mergeLocalRecords(store: Store, guest: Store): Store {
  const ids = new Set(store.entries.map((e) => e.id));
  const incoming = guest.entries.filter((e) => !ids.has(e.id));
  const needed = new Set(
    incoming.filter((e) => e.phase === "pre").map((e) => e.cycleId),
  );
  const mapping = new Map<string, string>();
  const added: TreatmentCycle[] = [];
  for (const cycle of guest.cycles) {
    if (!needed.has(cycle.id)) continue;
    const id = `local-${cycle.id}`.slice(0, 100);
    mapping.set(cycle.id, id);
    if (!store.cycles.some((c) => c.id === id))
      added.push({ ...cycle, id, name: `${cycle.name} (local)`.slice(0, 80) });
  }
  return {
    ...store,
    cycles: [...store.cycles, ...added],
    entries: [
      ...store.entries,
      ...incoming.map((e) =>
        e.phase === "pre" ? { ...e, cycleId: mapping.get(e.cycleId!)! } : e,
      ),
    ],
  };
}
