import { useState } from "react";
import type { CareDetails } from "./care";
import { diaperLabels, sides } from "./care";

export function careFromForm(
  kind: string,
  data: FormData,
): CareDetails | undefined {
  if (kind === "Mamada") {
    const method = data.get("feedingMethod");
    return method === "breast"
      ? {
          type: "feeding",
          method,
          side: data.get("side") as "left" | "right" | "both",
          durationSeconds: Number(data.get("durationMinutes")) * 60,
        }
      : {
          type: "feeding",
          method: method as "expressed" | "formula",
          volumeMl: Number(data.get("volumeMl")),
        };
  }
  if (kind === "Fralda")
    return {
      type: "diaper",
      contents: data.get("contents") as "wet" | "dirty" | "both",
    };
  if (kind === "Sono")
    return {
      type: "sleep",
      durationSeconds: Number(data.get("durationMinutes")) * 60,
    };
}
export default function CareFields({
  kind,
  existing,
}: {
  kind: string;
  existing?: CareDetails;
}) {
  const [method, setMethod] = useState<string>(
    existing?.type === "feeding" ? existing.method : "breast",
  );
  return (
    <fieldset className="care-fields">
      <legend>
        {kind === "Mamada"
          ? "Como foi a alimentação?"
          : kind === "Fralda"
            ? "O que tinha na fralda?"
            : "Tempo de sono"}
      </legend>
      {kind === "Mamada" && (
        <label>
          Tipo de alimentação
          <select
            name="feedingMethod"
            value={method}
            onChange={(e) => setMethod(e.target.value)}
          >
            <option value="breast">No peito</option>
            <option value="expressed">Leite ordenhado</option>
            <option value="formula">Fórmula</option>
          </select>
        </label>
      )}
      {kind === "Mamada" && method === "breast" && (
        <label>
          Mama
          <select
            name="side"
            defaultValue={
              existing?.type === "feeding" && existing.method === "breast"
                ? existing.side
                : "left"
            }
          >
            {Object.entries(sides).map(([id, label]) => (
              <option key={id} value={id}>
                {label}
              </option>
            ))}
          </select>
        </label>
      )}
      {(kind === "Sono" || (kind === "Mamada" && method === "breast")) && (
        <label>
          Duração em minutos
          <input
            name="durationMinutes"
            type="number"
            min="0.001"
            step="any"
            defaultValue={
              existing?.type === "sleep" ||
              (existing?.type === "feeding" && existing.method === "breast")
                ? existing.durationSeconds / 60
                : undefined
            }
            required
            placeholder="Ex.: 15"
          />
        </label>
      )}
      {kind === "Mamada" && method !== "breast" && (
        <label>
          Volume em ml
          <input
            name="volumeMl"
            type="number"
            min="0.1"
            step="0.1"
            required
            placeholder="Volume registrado"
            defaultValue={
              existing?.type === "feeding" && existing.method !== "breast"
                ? existing.volumeMl
                : undefined
            }
          />
        </label>
      )}
      {kind === "Fralda" && (
        <label>
          Conteúdo
          <select
            name="contents"
            defaultValue={
              existing?.type === "diaper" ? existing.contents : "wet"
            }
          >
            {Object.entries(diaperLabels).map(([id, label]) => (
              <option key={id} value={id}>
                {label}
              </option>
            ))}
          </select>
        </label>
      )}
    </fieldset>
  );
}
