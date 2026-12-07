import { useEffect, useRef, useState, type FormEvent } from "react";
import { Plus, Pencil, X, Layers } from "lucide-react";
import {
  cycleSchema,
  makeCycle,
  outcomeLabels,
  statusLabels,
  type TreatmentCycle,
} from "./cycles";
import { localDate, type Store } from "./domain";
import { money, sumCosts } from "./money";
export default function CycleManager({
  store,
  select,
  save,
}: {
  store: Store;
  select: (id: string) => void;
  save: (cycle: TreatmentCycle) => void;
}) {
  const active = store.cycles.find((c) => c.id === store.activeCycleId)!;
  const [draft, setDraft] = useState<TreatmentCycle | null>(null);
  const [error, setError] = useState("");
  const dialog = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    if (draft) dialog.current?.showModal();
  }, [draft]);
  const close = () => {
    dialog.current?.close();
    setDraft(null);
    setError("");
  };
  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!draft) return;
    const data = new FormData(event.currentTarget);
    const parsed = cycleSchema.safeParse({
      ...draft,
      name: String(data.get("name")).trim(),
      startDate: String(data.get("startDate")),
      endDate: String(data.get("endDate")),
      status: String(data.get("status")),
      outcome: String(data.get("outcome")),
      notes: String(data.get("notes")),
    });
    if (!parsed.success) {
      setError(
        "Confira o nome, as datas e os dados do ciclo. A data final não pode vir antes da inicial.",
      );
      return;
    }
    save(parsed.data);
    close();
  }
  return (
    <section className="cycle-manager card" aria-label="Ciclos de FIV">
      <div className="cycle-picker">
        <Layers size={20} />
        <label>
          Ciclo em foco
          <select
            aria-label="Ciclo em foco"
            value={store.activeCycleId}
            onChange={(e) => select(e.target.value)}
          >
            {store.cycles.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
          </select>
        </label>
        <button
          className="icon-button"
          aria-label="Editar ciclo em foco"
          onClick={() => setDraft({ ...active })}
        >
          <Pencil size={17} />
        </button>
        <button
          className="button secondary"
          onClick={() =>
            setDraft({
              ...makeCycle(crypto.randomUUID(), "Novo ciclo"),
              startDate: localDate(),
            })
          }
          disabled={store.cycles.length >= 100}
        >
          <Plus size={16} /> Novo ciclo
        </button>
      </div>
      <div className="cycle-overview">
        <span>
          {statusLabels[active.status]} · {outcomeLabels[active.outcome]}
        </span>
        <strong>
          {money(
            sumCosts(
              store.entries.filter(
                (e) => e.phase === "pre" && e.cycleId === active.id,
              ),
            ),
          )}{" "}
          <small>informados neste ciclo</small>
        </strong>
      </div>
      {active.name === "Histórico anterior" && (
        <p className="form-hint">
          Seus registros antigos foram preservados juntos, sem adivinhar a
          tentativa. Edite cada registro para movê-lo ao ciclo correspondente.
        </p>
      )}
      {draft && (
        <dialog ref={dialog} onCancel={close}>
          <div className="modal-header">
            <h2>
              {store.cycles.some((c) => c.id === draft.id)
                ? "Editar ciclo"
                : "Uma nova tentativa"}
            </h2>
            <button aria-label="Fechar ciclo" onClick={close}>
              <X size={20} />
            </button>
          </div>
          <form className="form" onSubmit={submit}>
            <label>
              Nome do ciclo
              <input
                name="name"
                maxLength={80}
                defaultValue={draft.name}
                required
              />
            </label>
            <div className="form-row">
              <label>
                Início do ciclo
                <input
                  type="date"
                  name="startDate"
                  defaultValue={draft.startDate}
                />
              </label>
              <label>
                Fim do ciclo
                <input
                  type="date"
                  name="endDate"
                  defaultValue={draft.endDate}
                />
              </label>
            </div>
            <label>
              Situação
              <select name="status" defaultValue={draft.status}>
                {Object.entries(statusLabels).map(([value, label]) => (
                  <option key={value} value={value}>
                    {label}
                  </option>
                ))}
              </select>
            </label>
            <label>
              Resultado informado
              <select name="outcome" defaultValue={draft.outcome}>
                {Object.entries(outcomeLabels).map(([value, label]) => (
                  <option key={value} value={value}>
                    {label}
                  </option>
                ))}
              </select>
            </label>
            <label>
              Anotações do ciclo
              <textarea
                name="notes"
                maxLength={1000}
                rows={3}
                defaultValue={draft.notes}
              />
            </label>
            <p className="form-hint">
              Datas, etapa, transferência e beta são próprios de cada ciclo. Um
              resultado informado não muda automaticamente a fase para gravidez.
            </p>
            {error && (
              <p className="account-error" role="alert">
                {error}
              </p>
            )}
            <button className="button primary" type="submit">
              Salvar ciclo
            </button>
          </form>
        </dialog>
      )}
    </section>
  );
}
