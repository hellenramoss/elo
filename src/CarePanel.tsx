import { useEffect, useState } from "react";
import { Baby, Check, Droplets, Moon, Pause, Play, Trash2 } from "lucide-react";
import {
  dailyCare,
  durationLabel,
  elapsed,
  sides,
  type CareTimer,
} from "./care";
import type { RecordEntry } from "./domain";

type Props = {
  timer: CareTimer | null;
  entries: RecordEntry[];
  today: string;
  start: (kind: "Mamada" | "Sono", side: "left" | "right") => void;
  toggle: () => void;
  finish: () => void;
  cancel: () => void;
};
export default function CarePanel({
  timer,
  entries,
  today,
  start,
  toggle,
  finish,
  cancel,
}: Props) {
  const [side, setSide] = useState<"left" | "right">("left");
  const [now, setNow] = useState(Date.now());
  const [confirmCancel, setConfirmCancel] = useState(false);
  useEffect(() => {
    setNow(Date.now());
    const id = window.setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(id);
  }, [timer]);
  useEffect(() => setConfirmCancel(false), [timer?.id]);
  const summary = dailyCare(entries, today);
  const seconds = timer ? Math.floor(elapsed(timer, now) / 1000) : 0;
  return (
    <section className="care-panel card" aria-label="Rotina do bebê">
      <div className="section-heading">
        <div>
          <p className="eyebrow">O TEMPO DOS PEQUENOS CUIDADOS</p>
          <h2>Uma rotina que vocês descobrem juntos.</h2>
        </div>
        <Baby size={23} />
      </div>
      <div className="care-summary">
        <div>
          <Droplets size={18} />
          <strong>{summary.feeds}</strong>
          <span>mamadas registradas</span>
        </div>
        <div>
          <Baby size={18} />
          <strong>{summary.diapers}</strong>
          <span>trocas registradas</span>
        </div>
        <div>
          <Moon size={18} />
          <strong>{durationLabel(summary.sleepSeconds)}</strong>
          <span>sono com duração registrada</span>
        </div>
      </div>
      <p className="summary-note">
        Registros iniciados hoje. O sono soma apenas registros com duração;
        cronômetros em andamento ainda não entram no resumo.
      </p>
      {timer ? (
        <div className="active-timer" aria-label="Cronômetro em andamento">
          <div>
            <p className="eyebrow">
              {timer.kind === "Sono"
                ? "SONINHO"
                : sides[timer.side].toLocaleUpperCase("pt-BR")}{" "}
              · {timer.runningSince ? "EM ANDAMENTO" : "PAUSADO"}
            </p>
            <output
              role="timer"
              aria-live="off"
              aria-label="Tempo do cronômetro"
            >
              {durationLabel(seconds)}
            </output>
            <p>
              Iniciado em{" "}
              {new Date(timer.startedAt).toLocaleString("pt-BR", {
                day: "2-digit",
                month: "2-digit",
                hour: "2-digit",
                minute: "2-digit",
              })}
              .{" "}
              {timer.runningSince
                ? "Continua contando ao fechar esta página."
                : "A pausa é preservada ao fechar esta página."}
            </p>
          </div>
          <div className="timer-actions">
            <button className="button secondary" onClick={toggle}>
              {timer.runningSince ? <Pause size={16} /> : <Play size={16} />}{" "}
              {timer.runningSince ? "Pausar" : "Retomar"}
            </button>
            <button
              className="button primary"
              disabled={seconds < 1}
              onClick={finish}
            >
              <Check size={17} /> Encerrar e salvar
            </button>
            <button
              className="icon-button"
              aria-label="Descartar cronômetro"
              onClick={() => setConfirmCancel((v) => !v)}
            >
              <Trash2 size={17} />
            </button>
          </div>
          {confirmCancel && (
            <div className="timer-confirm">
              <p>Descartar este tempo sem criar um registro?</p>
              <button className="danger-button" onClick={cancel}>
                Sim, descartar
              </button>
              <button
                className="text-button"
                onClick={() => setConfirmCancel(false)}
              >
                Continuar contando
              </button>
            </div>
          )}
        </div>
      ) : (
        <div className="timer-start">
          <label>
            Mama para cronometrar
            <select
              aria-label="Mama para cronometrar"
              value={side}
              onChange={(e) => setSide(e.target.value as "left" | "right")}
            >
              <option value="left">Esquerda</option>
              <option value="right">Direita</option>
            </select>
          </label>
          <button
            className="button primary"
            onClick={() => start("Mamada", side)}
          >
            <Play size={15} /> Iniciar mamada
          </button>
          <button
            className="button secondary"
            onClick={() => start("Sono", side)}
          >
            <Moon size={17} /> Iniciar sono
          </button>
          <p>
            Um cronômetro por vez. Você também pode registrar algo que já
            aconteceu pelos atalhos abaixo.
          </p>
        </div>
      )}
    </section>
  );
}
