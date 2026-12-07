import {
  validCareDetails,
  validTimer,
  type CareDetails,
  type CareTimer,
} from "./care.js";
import { fertilitySchema, type FertilityDetails } from "./fertility.js";
import {
  cycleSchema,
  INITIAL_CYCLE_ID,
  makeCycle,
  treatmentFrom,
  type TreatmentCycle,
} from "./cycles.js";
import { validCost } from "./money.js";
export type Phase = "pre" | "pregnancy" | "baby";
export type Stage =
  "preparation" | "stimulation" | "endometrium" | "transfer" | "waiting";
export type RecordEntry = {
  id: string;
  phase: Phase;
  kind: string;
  date: string;
  time: string;
  note: string;
  detail: string;
  createdAt: string;
  care?: CareDetails;
  fertility?: FertilityDetails;
  cycleId?: string;
  costCents?: number;
};
export type Settings = {
  phase: Phase;
  stage: Stage;
  reference: string;
  pregnancyReference: string;
  birthDate: string;
  embryoDay: 3 | 5 | 6;
  betaDate?: string;
};
export type Store = {
  version: 3;
  settings: Settings;
  entries: RecordEntry[];
  activeTimer: CareTimer | null;
  cycles: TreatmentCycle[];
  activeCycleId: string;
};
export const STORAGE_KEY = "elo.prototype.v1";
export const phases: { id: Phase; label: string; subtitle: string }[] = [
  { id: "pre", label: "Antes da gravidez", subtitle: "Preparação e FIV" },
  {
    id: "pregnancy",
    label: "Minha gravidez",
    subtitle: "Uma descoberta por dia",
  },
  { id: "baby", label: "Meu bebê", subtitle: "Os primeiros encontros" },
];
export const stages: { id: Stage; label: string }[] = [
  { id: "preparation", label: "Preparação" },
  { id: "stimulation", label: "Estimulação" },
  { id: "endometrium", label: "Preparo endometrial" },
  { id: "transfer", label: "Transferência" },
  { id: "waiting", label: "Espera pelo beta" },
];
export const kinds: Record<Phase, string[]> = {
  pre: ["Sintoma", "Medicamento", "Exame", "Consulta", "Humor", "Despesa"],
  pregnancy: [
    "Sintoma",
    "Medicamento",
    "Exame",
    "Consulta",
    "Movimentos",
    "Humor",
    "Despesa",
  ],
  baby: [
    "Mamada",
    "Fralda",
    "Sono",
    "Medicamento",
    "Banho",
    "Choro",
    "Crescimento",
    "Consulta",
    "Pós-parto",
    "Despesa",
  ],
};
export function localDate(now = new Date()): string {
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}-${String(now.getDate()).padStart(2, "0")}`;
}
export function isDate(value: unknown): value is string {
  if (typeof value !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(value))
    return false;
  const date = new Date(value + "T12:00:00Z");
  return (
    Number.isFinite(date.getTime()) && date.toISOString().slice(0, 10) === value
  );
}
export function daysBetween(start: string, end: string): number | null {
  if (!isDate(start) || !isDate(end)) return null;
  return Math.round(
    (Date.parse(end + "T12:00:00Z") - Date.parse(start + "T12:00:00Z")) /
      86400000,
  );
}
export function journeyLabel(settings: Settings, today = localDate()): string {
  if (settings.phase === "pregnancy") {
    const day = daysBetween(settings.pregnancyReference, today);
    return day === null
      ? "Configure sua semana"
      : day < 0
        ? "Confira a data de referência"
        : `${Math.floor(day / 7)} semanas e ${day % 7} dias`;
  }
  if (settings.phase === "baby") {
    const day = daysBetween(settings.birthDate, today);
    return day === null
      ? "Cada dia, uma descoberta"
      : day < 0
        ? "Confira a data de nascimento"
        : `${day} ${day === 1 ? "dia de vida" : "dias de vida"}`;
  }
  const day = daysBetween(settings.reference, today);
  if (day === null) return stages.find((s) => s.id === settings.stage)!.label;
  if (day < 0) return `Faltam ${-day} dias para a data de referência`;
  return settings.stage === "waiting" || settings.stage === "transfer"
    ? `D${day} após a transferência · embrião D${settings.embryoDay}`
    : `Dia ${day + 1} · ${stages.find((s) => s.id === settings.stage)!.label}`;
}
export function initialStore(): Store {
  return {
    version: 3,
    settings: {
      phase: "pre",
      stage: "preparation",
      reference: "",
      pregnancyReference: "",
      birthDate: "",
      embryoDay: 5,
      betaDate: "",
    },
    entries: [],
    activeTimer: null,
    cycles: [makeCycle(INITIAL_CYCLE_ID, "Primeiro ciclo")],
    activeCycleId: INITIAL_CYCLE_ID,
  };
}
export function readStore(raw: string | null): Store {
  if (!raw) return initialStore();
  try {
    const parsed = JSON.parse(raw);
    const s = parsed.settings;
    if (
      ![1, 2, 3].includes(parsed.version) ||
      !s ||
      !phases.some((p) => p.id === s.phase) ||
      !stages.some((t) => t.id === s.stage) ||
      ![3, 5, 6].includes(s.embryoDay) ||
      ![s.reference, s.pregnancyReference, s.birthDate].every(
        (d) => d === "" || isDate(d),
      ) ||
      (s.betaDate !== undefined && s.betaDate !== "" && !isDate(s.betaDate)) ||
      !Array.isArray(parsed.entries)
    )
      return initialStore();
    const entries = parsed.entries.filter(
      (e: RecordEntry) =>
        e &&
        typeof e.id === "string" &&
        phases.some((p) => p.id === e.phase) &&
        kinds[e.phase]?.includes(e.kind) &&
        isDate(e.date) &&
        typeof e.time === "string" &&
        /^([01]\d|2[0-3]):[0-5]\d$/.test(e.time) &&
        [e.note, e.detail, e.createdAt].every((v) => typeof v === "string"),
    );
    const normalizedEntries = entries.map((entry: RecordEntry) => {
      const { care, fertility, cycleId, costCents, ...base } = entry;
      const compatible =
        validCareDetails(care) &&
        base.phase === "baby" &&
        ((care.type === "feeding" && base.kind === "Mamada") ||
          (care.type === "diaper" && base.kind === "Fralda") ||
          (care.type === "sleep" && base.kind === "Sono"));
      const parsedFertility = fertilitySchema.safeParse(fertility);
      const validFertility =
        parsedFertility.success &&
        base.phase === "pre" &&
        ((parsedFertility.data.type === "ultrasound" &&
          base.kind === "Exame") ||
          (parsedFertility.data.type === "symptom" && base.kind === "Sintoma"));
      return {
        ...base,
        ...(compatible ? { care } : {}),
        ...(validFertility ? { fertility: parsedFertility.data } : {}),
        ...(typeof cycleId === "string" && base.phase === "pre"
          ? { cycleId }
          : {}),
        ...(validCost(costCents) ? { costCents } : {}),
      };
    });
    const cycles: TreatmentCycle[] =
      parsed.version === 3 && Array.isArray(parsed.cycles)
        ? parsed.cycles
            .map((c: unknown) => cycleSchema.safeParse(c))
            .filter((c: { success: boolean }) => c.success)
            .map((c: { data: TreatmentCycle }) => c.data)
        : [];
    const uniqueCycles = cycles.filter(
      (c, i) => cycles.findIndex((other) => other.id === c.id) === i,
    );
    if (parsed.version < 3 || uniqueCycles.length === 0)
      uniqueCycles.push(
        makeCycle(
          INITIAL_CYCLE_ID,
          normalizedEntries.some((e: RecordEntry) => e.phase === "pre")
            ? "Histórico anterior"
            : "Primeiro ciclo",
          treatmentFrom(s),
        ),
      );
    let orphanCycle: TreatmentCycle | undefined;
    const assignedEntries = normalizedEntries.map((e: RecordEntry) => {
      if (e.phase !== "pre") return e;
      if (parsed.version < 3) return { ...e, cycleId: INITIAL_CYCLE_ID };
      if (uniqueCycles.some((c) => c.id === e.cycleId)) return e;
      if (!orphanCycle) {
        orphanCycle =
          uniqueCycles.find((c) => c.id === "cycle-recovered") ??
          makeCycle("cycle-recovered", "Registros recuperados");
        if (!uniqueCycles.some((c) => c.id === orphanCycle!.id))
          uniqueCycles.push(orphanCycle);
      }
      return { ...e, cycleId: orphanCycle.id };
    });
    const selected =
      uniqueCycles.find((c) => c.id === parsed.activeCycleId) ??
      uniqueCycles[0];
    return {
      version: 3,
      settings: {
        ...s,
        ...selected.treatment,
        betaDate: selected.treatment.betaDate,
      },
      entries: assignedEntries,
      activeTimer: validTimer(parsed.activeTimer) ? parsed.activeTimer : null,
      cycles: uniqueCycles,
      activeCycleId: selected.id,
    };
  } catch {
    return initialStore();
  }
}
export function exportStore(store: Store) {
  return JSON.stringify(
    { ...store, exportedAt: new Date().toISOString() },
    null,
    2,
  );
}
