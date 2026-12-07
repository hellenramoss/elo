import { z } from "zod";
import { isDate, readStore, kinds } from "./domain.js";
import { fertilitySchema } from "./fertility.js";
import { cycleSchema } from "./cycles.js";
import { MAX_COST_CENTS } from "./money.js";
const date = z.string().refine(isDate);
const dateOrEmpty = z.union([date, z.literal("")]);
const positive = z.number().finite().positive();
const care = z.union([
  z.object({
    type: z.literal("feeding"),
    method: z.literal("breast"),
    side: z.enum(["left", "right", "both"]),
    durationSeconds: positive,
  }),
  z.object({
    type: z.literal("feeding"),
    method: z.enum(["expressed", "formula"]),
    volumeMl: positive,
  }),
  z.object({
    type: z.literal("diaper"),
    contents: z.enum(["wet", "dirty", "both"]),
  }),
  z.object({ type: z.literal("sleep"), durationSeconds: positive }),
]);
const entry = z
  .object({
    id: z.string().min(1).max(100),
    phase: z.enum(["pre", "pregnancy", "baby"]),
    kind: z.string().max(40),
    date,
    time: z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/),
    detail: z.string().max(300),
    note: z.string().max(2000),
    createdAt: z.iso.datetime(),
    care: care.optional(),
    fertility: fertilitySchema.optional(),
    cycleId: z.string().min(1).max(100).optional(),
    costCents: z.number().int().min(0).max(MAX_COST_CENTS).optional(),
  })
  .refine(
    (e) =>
      !e.care ||
      (e.phase === "baby" &&
        ((e.care.type === "feeding" && e.kind === "Mamada") ||
          (e.care.type === "diaper" && e.kind === "Fralda") ||
          (e.care.type === "sleep" && e.kind === "Sono"))),
  );
const checkedEntry = entry
  .refine((e) => kinds[e.phase].includes(e.kind))
  .refine(
    (e) =>
      !e.fertility ||
      (e.phase === "pre" &&
        ((e.kind === "Exame" && e.fertility.type === "ultrasound") ||
          (e.kind === "Sintoma" && e.fertility.type === "symptom"))),
  );
const baseSnapshot = z.object({
  settings: z.object({
    phase: z.enum(["pre", "pregnancy", "baby"]),
    stage: z.enum([
      "preparation",
      "stimulation",
      "endometrium",
      "transfer",
      "waiting",
    ]),
    reference: dateOrEmpty,
    pregnancyReference: dateOrEmpty,
    birthDate: dateOrEmpty,
    embryoDay: z.union([z.literal(3), z.literal(5), z.literal(6)]),
    betaDate: dateOrEmpty.optional(),
  }),
  entries: z
    .array(checkedEntry)
    .max(10000)
    .refine(
      (entries) => new Set(entries.map((e) => e.id)).size === entries.length,
    ),
  activeTimer: z
    .object({
      id: z.string().min(1).max(100),
      kind: z.enum(["Mamada", "Sono"]),
      side: z.enum(["left", "right"]),
      startedAt: z.iso.datetime(),
      runningSince: z.iso.datetime().nullable(),
      elapsedMs: z.number().finite().nonnegative(),
    })
    .nullable(),
});
const currentSnapshot = baseSnapshot
  .extend({
    version: z.literal(3),
    cycles: z.array(cycleSchema).min(1).max(100),
    activeCycleId: z.string().min(1).max(100),
  })
  .superRefine((s, ctx) => {
    const ids = new Set(s.cycles.map((c) => c.id));
    if (ids.size !== s.cycles.length || !ids.has(s.activeCycleId))
      ctx.addIssue({ code: "custom", message: "Invalid cycle identifiers" });
    if (
      s.entries.some((e) =>
        e.phase === "pre"
          ? !e.cycleId || !ids.has(e.cycleId)
          : e.cycleId !== undefined,
      )
    )
      ctx.addIssue({
        code: "custom",
        message: "Record must reference its treatment cycle",
      });
    const active = s.cycles.find((c) => c.id === s.activeCycleId);
    if (
      active &&
      (active.treatment.stage !== s.settings.stage ||
        active.treatment.reference !== s.settings.reference ||
        active.treatment.embryoDay !== s.settings.embryoDay ||
        (active.treatment.betaDate ?? "") !== (s.settings.betaDate ?? ""))
    )
      ctx.addIssue({
        code: "custom",
        message: "Active cycle and journey must match",
      });
  });
const legacySnapshot = baseSnapshot
  .extend({
    version: z.union([z.literal(1), z.literal(2)]),
    activeTimer: baseSnapshot.shape.activeTimer.optional().default(null),
  })
  .transform((value) => readStore(JSON.stringify(value)));
export const snapshotSchema = z.union([currentSnapshot, legacySnapshot]);
