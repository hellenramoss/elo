import { ArrowDownToLine, Plus, Wallet } from "lucide-react";
import type { Phase, RecordEntry } from "./domain";
import type { TreatmentCycle } from "./cycles";
import { expensesCsv, money, sumCosts } from "./money";
type Props = {
  phase: Phase;
  entries: RecordEntry[];
  allEntries: RecordEntry[];
  cycles: TreatmentCycle[];
  cycleName?: string;
  record: () => void;
};
export default function ExpensePanel({
  phase,
  entries,
  allEntries,
  cycles,
  cycleName,
  record,
}: Props) {
  const informed = entries.filter((e) => e.costCents !== undefined);
  const groups = new Map<string, number>();
  for (const e of informed)
    groups.set(e.kind, (groups.get(e.kind) ?? 0) + e.costCents!);
  const csv = () => {
    const value = expensesCsv(
      entries,
      new Map(cycles.map((c) => [c.id, c.name])),
    );
    const url = URL.createObjectURL(
      new Blob([value], { type: "text/csv;charset=utf-8" }),
    );
    const a = document.createElement("a");
    a.href = url;
    a.download = `elo-despesas-${phase}.csv`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  };
  return (
    <section className="card expense-panel" aria-label="Resumo de despesas">
      <div className="section-heading">
        <div>
          <p className="eyebrow">CUIDAR TAMBÉM É SE ORGANIZAR</p>
          <h2>
            {phase === "pre"
              ? `Despesas · ${cycleName}`
              : "Despesas desta fase"}
          </h2>
        </div>
        <Wallet size={23} />
      </div>
      <div className="expense-totals">
        <div>
          <span>{phase === "pre" ? "Neste ciclo" : "Nesta fase"}</span>
          <strong data-testid="expense-total">
            {money(sumCosts(entries))}
          </strong>
          <small>{informed.length} registros com valor informado</small>
        </div>
        {phase === "pre" && (
          <div>
            <span>Todos os ciclos de FIV</span>
            <strong>
              {money(sumCosts(allEntries.filter((e) => e.phase === "pre")))}
            </strong>
            <small>Somente registros da fase antes da gravidez</small>
          </div>
        )}
        <div>
          <span>Sem valor informado</span>
          <strong>{entries.length - informed.length}</strong>
          <small>
            Não entram na soma; campo vazio não significa custo zero
          </small>
        </div>
      </div>
      {groups.size > 0 && (
        <ul className="expense-categories">
          {[...groups].map(([category, value]) => (
            <li key={category}>
              <span>{category}</span>
              <strong>{money(value)}</strong>
            </li>
          ))}
        </ul>
      )}
      <div className="expense-actions">
        <button className="button secondary" onClick={record}>
          <Plus size={16} /> Registrar despesa
        </button>
        <button
          className="text-button"
          onClick={csv}
          disabled={informed.length === 0}
        >
          <ArrowDownToLine size={15} /> Exportar despesas em CSV
        </button>
      </div>
      <p className="form-hint">
        Totais dos valores que você registrou, em reais. Informe o gasto total
        deste registro, sem repetir o preço de uma compra em cada dose.
        Reembolsos, parcelamentos e outras moedas ainda não são calculados.
      </p>
    </section>
  );
}
