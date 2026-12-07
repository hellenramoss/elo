import { z } from "zod";
import { isDate } from "./domain.js";
import { fertilitySchema } from "./fertility.js";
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
  })
  .refine(
    (e) =>
      !e.care ||
      (e.phase === "baby" &&
        ((e.care.type === "feeding" && e.kind === "Mamada") ||
          (e.care.type === "diaper" && e.kind === "Fralda") ||
          (e.care.type === "sleep" && e.kind === "Sono"))),
  );
const checkedEntry = entry.refine(
  (e) =>
    !e.fertility ||
    (e.phase === "pre" &&
      ((e.kind === "Exame" && e.fertility.type === "ultrasound") ||
        (e.kind === "Sintoma" && e.fertility.type === "symptom"))),
);
export const snapshotSchema = z.object({
  version: z.literal(2),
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
