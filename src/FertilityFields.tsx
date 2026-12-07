import type { FertilityDetails } from "./fertility";
export default function FertilityFields({
  kind,
  existing,
  onMode,
  ultrasound,
}: {
  kind: string;
  existing?: FertilityDetails;
  onMode: (ultrasound: boolean) => void;
  ultrasound: boolean;
}) {
  if (kind === "Sintoma")
    return (
      <label>
        Intensidade
        <select
          name="severity"
          required
          defaultValue={existing?.type === "symptom" ? existing.severity : ""}
        >
          <option value="" disabled>
            Selecione como você percebeu
          </option>
          <option value="mild">Leve</option>
          <option value="moderate">Moderada</option>
          <option value="severe">Intensa</option>
        </select>
      </label>
    );
  const exam = existing?.type === "ultrasound" ? existing : undefined;
  return (
    <fieldset className="care-fields">
      <legend>Dados do exame</legend>
      <label>
        Tipo de exame
        <select
          name="examType"
          value={ultrasound ? "ultrasound" : "other"}
          onChange={(e) => onMode(e.target.value === "ultrasound")}
        >
          <option value="ultrasound">Ultrassom de acompanhamento</option>
          <option value="other">Outro exame / anotação</option>
        </select>
      </label>
      {ultrasound && (
        <>
          <label>
            Espessura do endométrio (mm)
            <input
              type="number"
              min="0"
              step="0.1"
              name="endometriumMm"
              placeholder="Conforme o laudo"
              defaultValue={exam?.endometriumMm}
            />
          </label>
          <label>
            Folículos do ovário esquerdo (mm)
            <textarea
              name="leftFollicles"
              rows={2}
              placeholder="Ex.: 12,5; 14; 16"
              defaultValue={exam?.leftFolliclesMm
                .map((n) => String(n).replace(".", ","))
                .join("; ")}
            />
          </label>
          <label>
            Folículos do ovário direito (mm)
            <textarea
              name="rightFollicles"
              rows={2}
              placeholder="Ex.: 13; 15,5"
              defaultValue={exam?.rightFolliclesMm
                .map((n) => String(n).replace(".", ","))
                .join("; ")}
            />
          </label>
          <p className="form-hint">
            Preencha pelo menos uma medida conforme o laudo. Separe folículos
            com ponto e vírgula; vírgula é decimal. Campo vazio significa “não
            informado”.
          </p>
        </>
      )}
    </fieldset>
  );
}
