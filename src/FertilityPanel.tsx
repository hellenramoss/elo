import { useEffect, useId, useState } from "react";
import { ArrowRight, CalendarDays, Heart, Plus, Ruler } from "lucide-react";
import { daysBetween, type RecordEntry, type Settings } from "./domain";
import { mm, severityLabels, waitContent } from "./fertility";
type Props = {
  settings: Settings;
  entries: RecordEntry[];
  today: string;
  configure: () => void;
  record: (kind: string, date?: string) => void;
  edit: (entry: RecordEntry) => void;
  focus: (structure: string) => void;
};
export default function FertilityPanel({
  settings,
  entries,
  today,
  configure,
  record,
  edit,
  focus,
}: Props) {
  const exams = entries
    .filter((e) => e.phase === "pre" && e.fertility?.type === "ultrasound")
    .sort((a, b) => (a.date + a.time).localeCompare(b.date + b.time));
  const latest = exams.at(-1);
  const ultrasound =
    latest?.fertility?.type === "ultrasound" ? latest.fertility : undefined;
  const points = exams
    .filter(
      (e) =>
        e.fertility?.type === "ultrasound" &&
        e.fertility.endometriumMm !== undefined,
    )
    .slice(-8);
  const plotId = useId();
  const values = points.map((e) =>
    e.fertility?.type === "ultrasound" ? e.fertility.endometriumMm! : 0,
  );
  const minTime = points.length
    ? Date.parse(points[0].date + "T" + points[0].time + ":00Z")
    : 0;
  const maxTime = points.length
    ? Date.parse(points.at(-1)!.date + "T" + points.at(-1)!.time + ":00Z")
    : 0;
  const path = points.map(
    (e, i) =>
      `${24 + (maxTime === minTime ? i / Math.max(points.length - 1, 1) : (Date.parse(e.date + "T" + e.time + ":00Z") - minTime) / (maxTime - minTime)) * 552},${100 - (values[i] / Math.max(...values, 1)) * 75}`,
  );
  const day = daysBetween(settings.reference, today);
  const [selectedDay, setSelectedDay] = useState(Math.max(0, day ?? 0));
  useEffect(
    () => setSelectedDay(Math.max(0, day ?? 0)),
    [settings.reference, day],
  );
  const waiting = ["transfer", "waiting"].includes(settings.stage);
  const selectedDate = settings.reference
    ? new Date(
        Date.parse(settings.reference + "T12:00:00Z") + selectedDay * 86400000,
      )
        .toISOString()
        .slice(0, 10)
    : today;
  const symptoms = entries.filter(
    (e) => e.phase === "pre" && e.kind === "Sintoma" && e.date === selectedDate,
  );
  const beta = daysBetween(today, settings.betaDate ?? "");
  const [title, body] = waitContent(selectedDay);
  const startDay = Math.max(0, selectedDay - 3);
  return (
    <>
      {waiting && (
        <section
          className="card waiting-panel"
          aria-label="Dias após a transferência"
        >
          <div className="section-heading">
            <div>
              <p className="eyebrow">A ESPERA TAMBÉM TEM CUIDADO</p>
              <h2>Seu dia, sem adivinhar o resultado.</h2>
            </div>
            <CalendarDays size={23} />
          </div>
          {day === null || day < 0 ? (
            <div className="waiting-empty">
              <p>
                {day === null
                  ? "Cadastre a data da transferência para acompanhar os dias."
                  : "Sua transferência está registrada para uma data futura. Confira sua jornada."}
              </p>
              <button className="text-button" onClick={configure}>
                Configurar transferência <ArrowRight size={15} />
              </button>
            </div>
          ) : (
            <>
              <div
                className="waiting-daystrip"
                aria-label="Escolher dia após a transferência"
              >
                {Array.from({ length: 8 }, (_, i) => startDay + i).map((n) => (
                  <button
                    key={n}
                    aria-pressed={selectedDay === n}
                    onClick={() => setSelectedDay(n)}
                  >
                    <strong>D{n}</strong>
                    <span>
                      {n === day ? "Hoje" : n > day ? "A seguir" : "Registro"}
                    </span>
                  </button>
                ))}
              </div>
              <div className="waiting-content">
                <div>
                  <p className="eyebrow">
                    D{selectedDay} APÓS A TRANSFERÊNCIA · EMBRIÃO D
                    {settings.embryoDay}
                  </p>
                  <h3>{title}</h3>
                  <p>{body}</p>
                  <small>
                    Conteúdo de organização e acolhimento. Não representa um
                    evento biológico confirmado.
                  </small>
                </div>
                <div className="beta-card">
                  <CalendarDays size={19} />
                  <strong>
                    {beta === null
                      ? "Quando é seu beta?"
                      : beta > 0
                        ? `Beta em ${beta} ${beta === 1 ? "dia" : "dias"}`
                        : beta === 0
                          ? "Data do beta: hoje"
                          : "A data registrada do beta passou"}
                  </strong>
                  <p>
                    {settings.betaDate
                      ? new Date(
                          settings.betaDate + "T12:00:00",
                        ).toLocaleDateString("pt-BR")
                      : "Informe a data orientada pela clínica."}
                  </p>
                  <button className="text-button" onClick={configure}>
                    {beta === null ? "Cadastrar data" : "Conferir data"}{" "}
                    <ArrowRight size={14} />
                  </button>
                </div>
              </div>
              <div className="waiting-symptoms">
                <div>
                  <strong>
                    Sintomas registrados em{" "}
                    {new Date(selectedDate + "T12:00:00").toLocaleDateString(
                      "pt-BR",
                    )}
                  </strong>
                  <span>
                    {symptoms.length}{" "}
                    {symptoms.length === 1 ? "registro" : "registros"}
                  </span>
                </div>
                {symptoms.length ? (
                  symptoms.map((e) => (
                    <button key={e.id} onClick={() => edit(e)}>
                      <Heart size={15} />
                      <span>{e.detail}</span>
                      <small>
                        {e.fertility?.type === "symptom"
                          ? severityLabels[e.fertility.severity]
                          : ""}{" "}
                        · {e.time}
                      </small>
                    </button>
                  ))
                ) : (
                  <p>
                    Nenhum sintoma registrado neste dia. A ausência de sintomas
                    não permite prever o resultado.
                  </p>
                )}
                {selectedDate <= today && (
                  <button
                    className="text-button"
                    onClick={() => record("Sintoma", selectedDate)}
                  >
                    <Plus size={15} /> Registrar um sintoma
                  </button>
                )}
              </div>
              {selectedDay !== day && (
                <button
                  className="text-button"
                  onClick={() => setSelectedDay(day)}
                >
                  Voltar para hoje <ArrowRight size={15} />
                </button>
              )}
            </>
          )}
        </section>
      )}
      <section className="card fertility-panel" aria-label="Exames de FIV">
        <div className="section-heading">
          <div>
            <p className="eyebrow">DO LAUDO PARA O SEU HISTÓRICO</p>
            <h2>Conheça seus registros de acompanhamento.</h2>
          </div>
          <button className="button secondary" onClick={() => record("Exame")}>
            <Plus size={16} /> Registrar exame
          </button>
        </div>
        <p className="fertility-caption">
          {latest
            ? `Último ultrassom registrado: ${new Date(latest.date + "T12:00:00").toLocaleDateString("pt-BR")} às ${latest.time}.`
            : "Registre medidas de ultrassom conforme o laudo recebido da equipe."}
        </p>
        <div className="fertility-metrics">
          <button onClick={() => focus("Endométrio")}>
            <Ruler size={18} />
            <span>Endométrio</span>
            <strong>
              {ultrasound?.endometriumMm !== undefined
                ? mm(ultrasound.endometriumMm)
                : "Não informado"}
            </strong>
            <small>
              Explorar estrutura em 3D <ArrowRight size={12} />
            </small>
          </button>
          {(["leftFolliclesMm", "rightFolliclesMm"] as const).map((key, i) => (
            <button key={key} onClick={() => focus("Ovários")}>
              <Heart size={18} />
              <span>Ovário {i === 0 ? "esquerdo" : "direito"}</span>
              <strong>
                {ultrasound?.[key].length
                  ? `${ultrasound[key].length} medidas`
                  : "Não informado"}
              </strong>
              <small>
                {ultrasound?.[key].length
                  ? ultrasound[key].map(mm).join(" · ")
                  : "Explorar estrutura em 3D"}
              </small>
            </button>
          ))}
        </div>
        {points.length >= 2 && (
          <div className="endometrium-chart">
            <strong>Medidas registradas do endométrio</strong>
            <svg viewBox="0 0 600 130" role="img" aria-labelledby={plotId}>
              <title id={plotId}>
                Histórico de até oito medidas do endométrio em milímetros.
                Valores completos na tabela de exames.
              </title>
              <line x1="24" x2="576" y1="100" y2="100" stroke="#dde1d1" />
              <polyline
                points={path.join(" ")}
                fill="none"
                stroke="#81966c"
                strokeWidth="2"
              />
              {path.map((p, i) => (
                <g key={points[i].id}>
                  <circle
                    cx={p.split(",")[0]}
                    cy={p.split(",")[1]}
                    r="4"
                    fill="#81966c"
                  />
                  <text
                    x={p.split(",")[0]}
                    y={Number(p.split(",")[1]) - 10}
                    textAnchor="middle"
                  >
                    {mm(values[i])}
                  </text>
                </g>
              ))}
            </svg>
            <div>
              <span>{points[0].date.split("-").reverse().join("/")}</span>
              <span>{points.at(-1)!.date.split("-").reverse().join("/")}</span>
            </div>
          </div>
        )}
        {exams.length > 0 && (
          <details className="exam-history">
            <summary>
              Consultar {exams.length}{" "}
              {exams.length === 1
                ? "ultrassom registrado"
                : "ultrassons registrados"}
            </summary>
            <div className="exam-table-scroll">
              <table>
                <caption>Medidas transcritas dos laudos pela paciente</caption>
                <thead>
                  <tr>
                    <th>Data</th>
                    <th>Endométrio</th>
                    <th>Ovário esquerdo</th>
                    <th>Ovário direito</th>
                    <th>
                      <span className="sr-only">Ações</span>
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {[...exams].reverse().map((e) => {
                    const f = e.fertility!;
                    if (f.type !== "ultrasound") return null;
                    return (
                      <tr key={e.id}>
                        <td>
                          {e.date.split("-").reverse().join("/")}
                          <small>{e.time}</small>
                        </td>
                        <td>
                          {f.endometriumMm !== undefined
                            ? mm(f.endometriumMm)
                            : "Não informado"}
                        </td>
                        <td>
                          {f.leftFolliclesMm.map(mm).join("; ") ||
                            "Não informado"}
                        </td>
                        <td>
                          {f.rightFolliclesMm.map(mm).join("; ") ||
                            "Não informado"}
                        </td>
                        <td>
                          <button
                            className="text-button"
                            aria-label={`Editar exame de ${e.date} às ${e.time}`}
                            onClick={() => edit(e)}
                          >
                            Editar
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </details>
        )}
        <p className="form-hint">
          Medidas informadas pela paciente; não são uma avaliação clínica. O
          histórico ainda reúne os registros de todas as tentativas. Folículos
          não são identificados individualmente entre exames. A cena 3D é
          educativa e não muda conforme estas medidas.
        </p>
      </section>
    </>
  );
}
