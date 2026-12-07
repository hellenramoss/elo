import {
  useEffect,
  useRef,
  useState,
  lazy,
  Suspense,
  type FormEvent,
  type ReactNode,
} from "react";
import {
  ArrowDownToLine,
  ArrowRight,
  Baby,
  CalendarDays,
  Check,
  ChevronRight,
  CircleHelp,
  Droplets,
  Heart,
  Leaf,
  Menu,
  Plus,
  Settings2,
  ShieldCheck,
  Sparkles,
  Sun,
  Trash2,
  Pencil,
  X,
} from "lucide-react";
const Scene = lazy(() => import("./Scene"));
import CareFields, { careFromForm } from "./CareFields";
import CarePanel from "./CarePanel";
import CloudPanel from "./CloudPanel";
import type { AccountUser } from "./auth";
import FertilityFields from "./FertilityFields";
import FertilityPanel from "./FertilityPanel";
import CycleManager from "./CycleManager";
import ExpensePanel from "./ExpensePanel";
import {
  changeCycle,
  saveCycle,
  updateSettings,
  type TreatmentCycle,
} from "./cycles";
import { money, moneyInput, parseMoney } from "./money";
import {
  fertilitySchema,
  fertilitySummary,
  parseFollicles,
  severityLabels,
  type FertilityDetails,
} from "./fertility";
import {
  careSummary,
  timerRecord,
  toggleTimer,
  validCareDetails,
} from "./care";
import { content, stageInfo } from "./content";
import {
  exportStore,
  initialStore,
  journeyLabel,
  kinds,
  localDate,
  phases,
  readStore,
  stages,
  STORAGE_KEY,
  type Phase,
  type RecordEntry,
  type Settings,
} from "./domain";

const phaseIcons = { pre: Leaf, pregnancy: Heart, baby: Baby };
type Panel = "today" | "history" | "learn";
function Modal({
  title,
  children,
  close,
}: {
  title: string;
  children: ReactNode;
  close: () => void;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const el = dialog.current;
    el?.showModal();
    return () => el?.close();
  }, []);
  return (
    <dialog
      ref={dialog}
      onCancel={close}
      onClick={(e) => {
        if (e.target === e.currentTarget) close();
      }}
    >
      <div className="modal-header">
        <h2>{title}</h2>
        <button onClick={close} aria-label="Fechar janela">
          <X size={21} />
        </button>
      </div>
      {children}
    </dialog>
  );
}
function RecordForm({
  phase,
  kind,
  save,
  close,
  entry,
  defaultDate,
  cycles,
  activeCycleId,
}: {
  phase: Phase;
  kind: string;
  save: (entry: RecordEntry) => void;
  close: () => void;
  entry?: RecordEntry;
  defaultDate?: string;
  cycles: TreatmentCycle[];
  activeCycleId: string;
}) {
  const [selected, setSelected] = useState(entry?.kind ?? kind);
  const [ultrasound, setUltrasound] = useState(
    !entry || entry.fertility?.type === "ultrasound",
  );
  const [error, setError] = useState("");
  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    const care = phase === "baby" ? careFromForm(selected, data) : undefined;
    if (care && !validCareDetails(care)) return;
    let fertility: FertilityDetails | undefined;
    let costCents: number | undefined;
    try {
      costCents = parseMoney(String(data.get("cost") ?? ""));
      if (phase === "pre" && selected === "Exame" && ultrasound) {
        const raw = String(data.get("endometriumMm") ?? "").trim();
        fertility = {
          type: "ultrasound",
          ...(raw ? { endometriumMm: Number(raw) } : {}),
          leftFolliclesMm: parseFollicles(
            String(data.get("leftFollicles") ?? ""),
          ),
          rightFolliclesMm: parseFollicles(
            String(data.get("rightFollicles") ?? ""),
          ),
        };
      }
      if (phase === "pre" && selected === "Sintoma")
        fertility = {
          type: "symptom",
          severity: String(data.get("severity")) as
            "mild" | "moderate" | "severe",
        };
      if (fertility && !fertilitySchema.safeParse(fertility).success) {
        setError(
          "Confira os campos. No ultrassom, informe pelo menos uma medida válida.",
        );
        return;
      }
    } catch (e) {
      setError((e as Error).message);
      return;
    }
    const detail = String(data.get("detail") ?? "").trim();
    if (!care && fertility?.type !== "ultrasound" && !detail) {
      setError("Descreva seu registro antes de salvar.");
      return;
    }
    save({
      id: entry?.id ?? crypto.randomUUID(),
      phase,
      kind: selected,
      date: String(data.get("date")),
      time: String(data.get("time")),
      detail: care
        ? careSummary(care)
        : fertility?.type === "ultrasound"
          ? fertilitySummary(fertility)
          : detail,
      note: String(data.get("note") || "").trim(),
      createdAt: entry?.createdAt ?? new Date().toISOString(),
      ...(care ? { care } : {}),
      ...(fertility ? { fertility } : {}),
      ...(costCents !== undefined ? { costCents } : {}),
      ...(phase === "pre" ? { cycleId: String(data.get("cycleId")) } : {}),
    });
    close();
  };
  const placeholders: Record<string, string> = {
    Mamada: "Ex.: mama esquerda, 15 minutos",
    Fralda: "Ex.: xixi e cocô",
    Sono: "Ex.: das 13h às 14h, 1 hora",
    Medicamento: "Nome, dose e via conforme a prescrição",
    Exame: "Ex.: endométrio 8 mm, conforme o laudo",
    Sintoma: "Ex.: cólica leve, há 20 minutos",
    Choro: "Ex.: 10 minutos, antes da mamada",
    Banho: "Ex.: banho às 18h",
    Crescimento: "Ex.: peso informado na consulta",
    "Pós-parto": "Ex.: recuperação e como me sinto",
  };
  return (
    <Modal
      title={entry ? "Editar registro" : "Guardar um registro"}
      close={close}
    >
      <form onSubmit={submit} className="form">
        <label>
          O que você quer registrar?
          <select
            value={selected}
            onChange={(e) => {
              setSelected(e.target.value);
              setError("");
              setUltrasound(true);
            }}
          >
            {kinds[phase].map((k) => (
              <option key={k}>{k}</option>
            ))}
          </select>
        </label>
        {phase === "pre" && (
          <label>
            Ciclo deste registro
            <select
              name="cycleId"
              defaultValue={entry?.cycleId ?? activeCycleId}
              required
            >
              {cycles.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </select>
          </label>
        )}
        <div className="form-row">
          <label>
            Data
            <input
              type="date"
              name="date"
              defaultValue={entry?.date ?? defaultDate ?? localDate()}
              max={localDate()}
              required
            />
          </label>
          <label>
            Horário
            <input
              type="time"
              name="time"
              defaultValue={
                entry?.time ?? new Date().toTimeString().slice(0, 5)
              }
              required
            />
          </label>
        </div>
        {phase === "pre" && ["Exame", "Sintoma"].includes(selected) && (
          <FertilityFields
            kind={selected}
            existing={entry?.fertility}
            ultrasound={ultrasound}
            onMode={setUltrasound}
          />
        )}
        {phase === "baby" && ["Mamada", "Fralda", "Sono"].includes(selected) ? (
          <CareFields key={selected} kind={selected} existing={entry?.care} />
        ) : (
          !(phase === "pre" && selected === "Exame" && ultrasound) && (
            <label>
              Detalhes
              <input
                name="detail"
                placeholder={placeholders[selected] || "O que aconteceu?"}
                maxLength={300}
                defaultValue={entry?.detail}
                required
              />
            </label>
          )
        )}
        <label>
          Valor gasto (R$) <span>(opcional)</span>
          <input
            aria-label="Valor gasto (R$)"
            name="cost"
            inputMode="decimal"
            type="text"
            maxLength={30}
            defaultValue={moneyInput(entry?.costCents)}
            placeholder="Ex.: 1.234,56"
          />
          <span>
            Gasto total deste registro. Deixe vazio se não informado; use 0,00
            se não houve custo.
          </span>
        </label>
        <label>
          Uma nota para lembrar <span>(opcional)</span>
          <textarea
            name="note"
            rows={3}
            maxLength={2000}
            placeholder="Este espaço é seu."
            defaultValue={entry?.note}
          />
        </label>
        {selected === "Medicamento" && (
          <p className="form-hint">
            Registre o que foi prescrito. O Elo não sugere doses nem envia
            lembretes nesta versão.
          </p>
        )}
        <p className="form-hint">
          <ShieldCheck size={16} /> Este registro fica apenas neste navegador.
          Use dados fictícios para explorar o protótipo.
        </p>
        {error && (
          <p className="account-error" role="alert">
            {error}
          </p>
        )}
        <button className="button primary" type="submit">
          <Check size={17} /> {entry ? "Salvar alterações" : "Salvar registro"}
        </button>
      </form>
    </Modal>
  );
}
function SettingsForm({
  settings,
  save,
  close,
}: {
  settings: Settings;
  save: (settings: Settings) => void;
  close: () => void;
}) {
  const [draft, setDraft] = useState(settings);
  return (
    <Modal title="Seu momento, seu tempo" close={close}>
      <form
        className="form"
        onSubmit={(e) => {
          e.preventDefault();
          save(draft);
          close();
        }}
      >
        <p className="form-intro">
          As fases mudam quando você escolher. Nenhuma transição acontece
          automaticamente.
        </p>
        <label>
          Minha fase
          <select
            value={draft.phase}
            onChange={(e) =>
              setDraft({ ...draft, phase: e.target.value as Phase })
            }
          >
            {phases.map((p) => (
              <option value={p.id} key={p.id}>
                {p.label}
              </option>
            ))}
          </select>
        </label>
        {draft.phase === "pre" && (
          <>
            <label>
              Etapa do tratamento
              <select
                value={draft.stage}
                onChange={(e) =>
                  setDraft({
                    ...draft,
                    stage: e.target.value as Settings["stage"],
                    reference: "",
                  })
                }
              >
                {stages.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.label}
                  </option>
                ))}
              </select>
            </label>
            <label>
              {["waiting", "transfer"].includes(draft.stage)
                ? "Data da transferência"
                : "Data de início desta etapa"}
              <input
                type="date"
                value={draft.reference}
                onChange={(e) =>
                  setDraft({ ...draft, reference: e.target.value })
                }
              />
            </label>
            {["waiting", "transfer"].includes(draft.stage) && (
              <>
                <label>
                  Idade do embrião na transferência
                  <select
                    value={draft.embryoDay}
                    onChange={(e) =>
                      setDraft({
                        ...draft,
                        embryoDay: Number(e.target.value) as 3 | 5 | 6,
                      })
                    }
                  >
                    <option value={3}>Dia 3</option>
                    <option value={5}>Dia 5</option>
                    <option value={6}>Dia 6</option>
                  </select>
                </label>
                <label>
                  Data do beta orientada pela clínica
                  <input
                    type="date"
                    min={draft.reference || undefined}
                    value={draft.betaDate ?? ""}
                    onChange={(e) =>
                      setDraft({ ...draft, betaDate: e.target.value })
                    }
                  />
                </label>
              </>
            )}
          </>
        )}
        {draft.phase === "pregnancy" && (
          <>
            <label>
              Data de referência para 0 semanas
              <input
                type="date"
                max={localDate()}
                value={draft.pregnancyReference}
                onChange={(e) =>
                  setDraft({ ...draft, pregnancyReference: e.target.value })
                }
              />
            </label>
            <p className="form-hint">
              Use a data da última menstruação ou a data equivalente orientada
              pela equipe. Na FIV, não use a data da transferência neste campo.
              A contagem é informativa e deve ser confirmada pela equipe.
            </p>
          </>
        )}
        {draft.phase === "baby" && (
          <label>
            Data de nascimento
            <input
              type="date"
              max={localDate()}
              value={draft.birthDate}
              onChange={(e) =>
                setDraft({ ...draft, birthDate: e.target.value })
              }
            />
          </label>
        )}
        <button className="button primary" type="submit">
          Salvar meu momento <ArrowRight size={17} />
        </button>
      </form>
    </Modal>
  );
}

export default function App({
  user = null,
  onAccount,
}: {
  user?: AccountUser | null;
  onAccount?: () => void;
}) {
  const storageKey = user ? `elo.account.${user.id}.v2` : STORAGE_KEY;
  const [store, setStore] = useState(() => {
    try {
      return readStore(localStorage.getItem(storageKey));
    } catch {
      return initialStore();
    }
  });
  const [storageError, setStorageError] = useState(false);
  const [panel, setPanel] = useState<Panel>("today");
  const [recordKind, setRecordKind] = useState<string | null>(null);
  const [editEntry, setEditEntry] = useState<RecordEntry | undefined>();
  const [recordDate, setRecordDate] = useState<string | undefined>();
  const [focusRequest, setFocusRequest] = useState<{
    name: string;
    id: number;
  } | null>(null);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [notice, setNotice] = useState("");
  const [today, setToday] = useState(localDate());
  useEffect(() => {
    const timer = window.setInterval(() => setToday(localDate()), 60000);
    return () => clearInterval(timer);
  }, []);
  useEffect(() => {
    try {
      localStorage.setItem(storageKey, JSON.stringify(store));
      setStorageError(false);
    } catch {
      setStorageError(true);
    }
  }, [store]);
  useEffect(() => {
    if (!notice) return;
    const timer = window.setTimeout(() => setNotice(""), 4500);
    return () => clearTimeout(timer);
  }, [notice]);
  const { phase, stage } = store.settings;
  const text = content[phase];
  const phaseEntries = store.entries
    .filter(
      (e) =>
        e.phase === phase &&
        (phase !== "pre" || e.cycleId === store.activeCycleId),
    )
    .sort((a, b) => `${b.date}T${b.time}`.localeCompare(`${a.date}T${a.time}`));
  const todaysEntries = phaseEntries.filter((e) => e.date === today);
  const changePhase = (next: Phase) => {
    setStore((s) => ({ ...s, settings: { ...s.settings, phase: next } }));
    setMenuOpen(false);
  };
  const addRecord = (entry: RecordEntry) => {
    setStore((s) => ({
      ...s,
      entries: s.entries.some((e) => e.id === entry.id)
        ? s.entries.map((e) => (e.id === entry.id ? entry : e))
        : [...s.entries, entry],
    }));
    setNotice("Seu registro foi guardado.");
  };
  const startTimer = (kind: "Mamada" | "Sono", side: "left" | "right") => {
    const stamp = new Date().toISOString();
    setStore((s) =>
      s.activeTimer
        ? s
        : {
            ...s,
            activeTimer: {
              id: crypto.randomUUID(),
              kind,
              side,
              startedAt: stamp,
              runningSince: stamp,
              elapsedMs: 0,
            },
          },
    );
  };
  const finishTimer = () => {
    setStore((s) => {
      if (!s.activeTimer) return s;
      const entry = timerRecord(s.activeTimer);
      if (!entry) return s;
      return {
        ...s,
        activeTimer: null,
        entries: [...s.entries.filter((e) => e.id !== entry.id), entry],
      };
    });
    setNotice("Tempo guardado no histórico do bebê.");
  };
  const download = () => {
    const url = URL.createObjectURL(
      new Blob([exportStore(store)], { type: "application/json" }),
    );
    const link = document.createElement("a");
    link.href = url;
    link.download = `elo-registros-${today}.json`;
    link.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    setNotice("Exportação preparada. O arquivo contém seus registros.");
  };
  const entriesList = (entries: RecordEntry[]) =>
    entries.length ? (
      <div className="entries">
        {entries.map((e) => (
          <article className="entry" key={e.id}>
            <span className="entry-icon">
              {e.kind === "Mamada" ? (
                <Droplets size={18} />
              ) : (
                <Heart size={18} />
              )}
            </span>
            <div>
              <strong>{e.kind}</strong>
              <p>{e.detail}</p>
              {e.costCents !== undefined && (
                <p className="record-cost">{money(e.costCents)}</p>
              )}
              {e.fertility?.type === "symptom" && (
                <small>
                  Intensidade{" "}
                  {severityLabels[e.fertility.severity].toLocaleLowerCase(
                    "pt-BR",
                  )}
                </small>
              )}
              {e.note && <p className="entry-note">{e.note}</p>}
              <small>
                {new Date(e.date + "T12:00:00").toLocaleDateString("pt-BR")} ·{" "}
                {e.time}
              </small>
            </div>
            <button
              className="icon-button"
              aria-label={`Editar registro de ${e.kind} ${e.time}`}
              onClick={() => {
                setEditEntry(e);
                setRecordKind(e.kind);
              }}
            >
              <Pencil size={16} />
            </button>
            <button
              className="icon-button"
              aria-label={`Excluir registro de ${e.kind} ${e.time}`}
              onClick={() => {
                setStore((s) => ({
                  ...s,
                  entries: s.entries.filter((item) => item.id !== e.id),
                }));
                setNotice("Registro excluído.");
              }}
            >
              <Trash2 size={16} />
            </button>
          </article>
        ))}
      </div>
    ) : (
      <div className="empty">
        <div className="empty-icon">
          <Heart size={24} />
        </div>
        <h3>O primeiro registro começa com você.</h3>
        <p>Guarde um cuidado, uma sensação ou uma pequena descoberta.</p>
        <button
          className="text-button"
          onClick={() => setRecordKind(kinds[phase][0])}
        >
          Fazer meu primeiro registro <ArrowRight size={16} />
        </button>
      </div>
    );

  return (
    <div className="app-shell">
      <aside className={`sidebar ${menuOpen ? "open" : ""}`}>
        <a
          className="brand"
          href="#"
          onClick={(e) => {
            e.preventDefault();
            setPanel("today");
            setMenuOpen(false);
          }}
          aria-label="Elo, início"
        >
          <span className="brand-symbol">∞</span> elo
          <span className="brand-period">.</span>
        </a>
        <p className="brand-caption">CADA ETAPA, UM NOVO ELO</p>
        <div className="nav-caption">SEU ESPAÇO</div>
        <nav aria-label="Navegação principal">
          {(
            [
              { id: "today", name: "Meu dia", icon: Sun },
              { id: "history", name: "Meus registros", icon: CalendarDays },
              { id: "learn", name: "Descobrir", icon: Sparkles },
            ] as const
          ).map((item) => (
            <button
              key={item.id}
              className={`nav-item ${panel === item.id ? "active" : ""}`}
              onClick={() => {
                setPanel(item.id);
                setMenuOpen(false);
              }}
            >
              <item.icon size={20} />
              {item.name}
              {panel === item.id && <span className="nav-dot" />}
            </button>
          ))}
        </nav>
        <div className="nav-caption phase-caption">MINHA JORNADA</div>
        <nav aria-label="Fases da jornada">
          {phases.map((p) => {
            const Icon = phaseIcons[p.id];
            return (
              <button
                className={`journey-item ${phase === p.id ? "selected" : ""}`}
                key={p.id}
                aria-pressed={phase === p.id}
                onClick={() => changePhase(p.id)}
              >
                <span className="journey-icon">
                  <Icon size={19} />
                </span>
                <span>
                  <strong>{p.label}</strong>
                  <small>{p.subtitle}</small>
                </span>
                {phase === p.id && <ChevronRight size={16} />}
              </button>
            );
          })}
        </nav>
        <div className="sidebar-bottom">
          <div className="sidebar-note">
            <span>um lembrete gentil</span>
            <p>Você não precisa ter todas as respostas hoje.</p>
            <Heart size={18} />
          </div>
          <button
            className="nav-item"
            onClick={() => {
              setSettingsOpen(true);
              setMenuOpen(false);
            }}
          >
            <Settings2 size={19} /> Meu momento
          </button>
          <span className="prototype-label">Elo · protótipo 0.5</span>
        </div>
      </aside>
      {menuOpen && (
        <button
          className="mobile-scrim"
          onClick={() => setMenuOpen(false)}
          aria-label="Fechar menu"
        />
      )}
      <div className="workspace">
        <header className="topbar">
          <div className="breadcrumb">
            <button
              className="mobile-menu icon-button"
              aria-label="Abrir menu"
              onClick={() => setMenuOpen(true)}
            >
              <Menu />
            </button>
            <span>Minha jornada</span>
            <ChevronRight size={14} />
            <strong>{phases.find((p) => p.id === phase)!.label}</strong>
          </div>
          <div className="topbar-right">
            {onAccount && (
              <button className="text-button" onClick={onAccount}>
                {user ? "Minha conta" : "Entrar / Criar conta"}
              </button>
            )}
            <span className="private-label">
              <ShieldCheck size={15} /> Seu espaço pessoal
            </span>
            <button
              className="avatar"
              aria-label="Configurar meu momento"
              onClick={() => setSettingsOpen(true)}
            >
              E
            </button>
          </div>
        </header>
        <main>
          <div className="date-line">
            <span className="date-dot" />
            {new Date(today + "T12:00:00").toLocaleDateString("pt-BR", {
              weekday: "long",
              day: "numeric",
              month: "long",
            })}
            <span className="beta-label">VERSÃO INICIAL</span>
          </div>
          <section className="page-heading">
            <div>
              <p className="eyebrow">
                {panel === "history"
                  ? "MEMÓRIAS DO CAMINHO"
                  : panel === "learn"
                    ? "CONHECER TAMBÉM É CUIDAR"
                    : text.eyebrow}
              </p>
              <h1>
                {panel === "history"
                  ? "Sua história, em pequenos registros."
                  : panel === "learn"
                    ? "Um olhar mais perto."
                    : text.title}
              </h1>
              <p className="intro">
                {panel === "history"
                  ? "Um espaço para revisitar os cuidados e descobertas desta fase."
                  : panel === "learn"
                    ? "Explore, pergunte e descubra no seu tempo."
                    : text.description}
              </p>
            </div>
            <button
              className="button primary heading-action"
              onClick={() => setRecordKind(kinds[phase][0])}
            >
              <Plus size={18} /> Novo registro
            </button>
          </section>
          <div className="prototype-banner">
            <ShieldCheck size={17} />
            <span>
              Protótipo para explorar com dados fictícios.{" "}
              {user
                ? "A cópia deste navegador é separada por conta. Use o painel abaixo para gravar ou carregar os registros."
                : "Registros ficam neste navegador. Você pode entrar para salvar uma cópia na conta."}{" "}
              Ainda não há integração com clínicas.
            </span>
          </div>
          {storageError && (
            <div role="alert" className="error-banner">
              Não foi possível salvar no navegador. Exporte os registros antes
              de sair para evitar perdê-los.
            </div>
          )}
          {user && <CloudPanel user={user} store={store} restore={setStore} />}
          {phase === "pre" && (
            <CycleManager
              store={store}
              select={(id) => setStore((s) => changeCycle(s, id))}
              save={(cycle) => setStore((s) => saveCycle(s, cycle))}
            />
          )}
          {store.activeTimer && (phase !== "baby" || panel !== "today") && (
            <div className="timer-notice">
              <span>
                Há um cronômetro de{" "}
                {store.activeTimer.kind.toLocaleLowerCase("pt-BR")}{" "}
                {store.activeTimer.runningSince ? "em andamento" : "pausado"}.
              </span>
              <button
                className="text-button"
                onClick={() => {
                  changePhase("baby");
                  setPanel("today");
                }}
              >
                Ver cronômetro <ArrowRight size={15} />
              </button>
            </div>
          )}
          {panel === "history" ? (
            <section className="card history-card">
              <div className="section-heading">
                <div>
                  <p className="eyebrow">
                    {phases.find((p) => p.id === phase)!.label}
                  </p>
                  <h2>
                    Meus registros{" "}
                    <span className="count">{phaseEntries.length}</span>
                  </h2>
                </div>
                <button className="button secondary" onClick={download}>
                  <ArrowDownToLine size={17} /> Exportar todos
                </button>
              </div>
              {entriesList(phaseEntries)}
              <div className="data-actions">
                <p>
                  O arquivo exportado inclui as três fases e pode conter
                  informações pessoais. Guarde-o em um local de sua confiança.
                </p>
                <button
                  className="danger-button"
                  onClick={() => setDeleting(true)}
                >
                  <Trash2 size={15} /> Apagar todos os dados
                </button>
              </div>
            </section>
          ) : (
            <>
              {phase === "baby" && panel === "today" && (
                <CarePanel
                  timer={store.activeTimer}
                  entries={store.entries}
                  today={today}
                  start={startTimer}
                  toggle={() =>
                    setStore((s) => ({
                      ...s,
                      activeTimer: s.activeTimer
                        ? toggleTimer(s.activeTimer)
                        : null,
                    }))
                  }
                  finish={finishTimer}
                  cancel={() => {
                    setStore((s) => ({ ...s, activeTimer: null }));
                    setNotice("Cronômetro descartado.");
                  }}
                />
              )}
              <div className="main-grid">
                <div className="visual-column">
                  <Suspense
                    fallback={
                      <div className="scene-loading" role="status">
                        Preparando sua experiência 3D…
                      </div>
                    }
                  >
                    <Scene
                      phase={phase}
                      stage={stage}
                      focusRequest={focusRequest}
                    />
                  </Suspense>
                  <div className="visual-caption">
                    <span className="caption-line" />
                    <span>
                      {phase === "pre"
                        ? "CONHECER O CORPO É PARTE DO CAMINHO"
                        : "CADA DESCOBERTA TEM O SEU TEMPO"}
                    </span>
                  </div>
                </div>
                <div className="right-column">
                  <section className="card moment-card">
                    <div className="card-kicker">
                      <Leaf size={16} />
                      <span>SEU MOMENTO</span>
                      <button
                        className="icon-button"
                        aria-label="Editar meu momento"
                        onClick={() => setSettingsOpen(true)}
                      >
                        <Settings2 size={17} />
                      </button>
                    </div>
                    <h2>{journeyLabel(store.settings, today)}</h2>
                    {phase === "pre" && (
                      <div
                        className="stage-progress"
                        aria-label="Etapas do tratamento"
                      >
                        {stages.map((s, i) => (
                          <button
                            title={s.label}
                            aria-label={`Selecionar etapa: ${s.label}`}
                            aria-pressed={s.id === stage}
                            key={s.id}
                            className={
                              i <= stages.findIndex((t) => t.id === stage)
                                ? "filled"
                                : ""
                            }
                            onClick={() =>
                              setStore((old) =>
                                updateSettings(old, {
                                  ...old.settings,
                                  stage: s.id,
                                  reference: "",
                                }),
                              )
                            }
                          />
                        ))}
                      </div>
                    )}
                    <p>
                      {phase === "pre"
                        ? stageInfo[stage].text
                        : phase === "pregnancy"
                          ? "Cadastre a data de referência orientada pela sua equipe para acompanhar a contagem em semanas e dias."
                          : "Um registro por vez ajuda a conhecer a rotina. Inclua os seus cuidados no pós-parto também."}
                    </p>
                    <button
                      className="text-button"
                      onClick={() => setSettingsOpen(true)}
                    >
                      Ajustar minha jornada <ArrowRight size={15} />
                    </button>
                  </section>
                  <section className="card discovery-card">
                    <span className="discovery-icon">
                      <Sparkles size={21} />
                    </span>
                    <p className="eyebrow">UMA DESCOBERTA PARA HOJE</p>
                    <h2>
                      {phase === "pre"
                        ? "Um lugar para começar."
                        : phase === "pregnancy"
                          ? "O tempo do desenvolvimento."
                          : "Aprendendo a se conhecer."}
                    </h2>
                    <p>{text.fact}</p>
                    <button
                      className="text-button"
                      onClick={() =>
                        setPanel(panel === "learn" ? "today" : "learn")
                      }
                    >
                      {panel === "learn"
                        ? "Voltar ao meu dia"
                        : "Explorar descobertas"}{" "}
                      <ArrowRight size={15} />
                    </button>
                  </section>
                </div>
              </div>
              {phase === "pre" && panel === "today" && (
                <FertilityPanel
                  settings={store.settings}
                  entries={phaseEntries}
                  today={today}
                  configure={() => setSettingsOpen(true)}
                  record={(kind, date) => {
                    setRecordDate(date);
                    setRecordKind(kind);
                  }}
                  edit={(entry) => {
                    setEditEntry(entry);
                    setRecordKind(entry.kind);
                  }}
                  focus={(name) => {
                    setFocusRequest({ name, id: Date.now() });
                    document
                      .querySelector('[aria-label="Explorar em 3D"]')
                      ?.scrollIntoView({
                        behavior: window.matchMedia(
                          "(prefers-reduced-motion: reduce)",
                        ).matches
                          ? "instant"
                          : "smooth",
                        block: "center",
                      });
                  }}
                />
              )}
              {panel === "learn" ? (
                <section className="card learn-card">
                  <p className="eyebrow">EXPLORAR COM CUIDADO</p>
                  <h2>{text.heading}</h2>
                  <p>{text.body}</p>
                  <div className="learn-prompts">
                    {text.prompts.map((p, i) => (
                      <article key={p}>
                        <span>0{i + 1}</span>
                        <h3>{p}</h3>
                        <p>
                          Leve essa pergunta ao seu diário ou à próxima conversa
                          com sua equipe.
                        </p>
                        <button
                          className="text-button"
                          onClick={() => setRecordKind(kinds[phase][0])}
                        >
                          Guardar uma anotação <Plus size={15} />
                        </button>
                      </article>
                    ))}
                  </div>
                  <p className="form-hint">
                    Conteúdo introdutório. A biblioteca por dia e semana,
                    referências e revisão médica fazem parte das próximas
                    entregas.
                  </p>
                </section>
              ) : (
                <>
                  <section className="quick-section">
                    <div className="section-heading">
                      <div>
                        <p className="eyebrow">
                          PEQUENOS CUIDADOS, TODOS OS DIAS
                        </p>
                        <h2>O que vamos guardar hoje?</h2>
                      </div>
                      <span className="section-aside">
                        Seu ritmo. Seu jeito.
                      </span>
                    </div>
                    <div className="quick-grid">
                      {kinds[phase].map((k, i) => {
                        const Icon =
                          k === "Mamada"
                            ? Droplets
                            : k === "Consulta" || k === "Exame"
                              ? CalendarDays
                              : k === "Humor"
                                ? Sun
                                : Heart;
                        return (
                          <button
                            key={k}
                            className="quick-card"
                            onClick={() => setRecordKind(k)}
                          >
                            <span className={`quick-icon tone-${i % 3}`}>
                              <Icon size={22} />
                            </span>
                            <strong>{k}</strong>
                            <Plus size={15} />
                          </button>
                        );
                      })}
                    </div>
                  </section>
                  <section className="card today-card">
                    <div className="section-heading">
                      <div>
                        <p className="eyebrow">UM POUCO DO SEU DIA</p>
                        <h2>
                          Registros de hoje{" "}
                          <span className="count">{todaysEntries.length}</span>
                        </h2>
                      </div>
                      <button
                        className="text-button"
                        onClick={() => setPanel("history")}
                      >
                        Ver histórico <ArrowRight size={16} />
                      </button>
                    </div>
                    {entriesList(todaysEntries)}
                  </section>
                </>
              )}
            </>
          )}
          {panel !== "learn" && (
            <ExpensePanel
              phase={phase}
              entries={phaseEntries}
              allEntries={store.entries}
              cycles={store.cycles}
              cycleName={
                store.cycles.find((c) => c.id === store.activeCycleId)?.name
              }
              record={() => setRecordKind("Despesa")}
            />
          )}
          <footer>
            <span className="footer-brand">elo.</span>
            <p>Conexão e cuidado em cada etapa.</p>
            <span>
              <CircleHelp size={14} /> Informativo · não substitui sua equipe de
              saúde
            </span>
          </footer>
        </main>
      </div>
      {notice && (
        <div className="toast" role="status">
          <Check size={17} />
          {notice}
        </div>
      )}
      {recordKind && (
        <RecordForm
          phase={phase}
          kind={recordKind}
          save={addRecord}
          close={() => {
            setRecordKind(null);
            setEditEntry(undefined);
            setRecordDate(undefined);
          }}
          entry={editEntry}
          defaultDate={recordDate}
          cycles={store.cycles}
          activeCycleId={store.activeCycleId}
        />
      )}
      {settingsOpen && (
        <SettingsForm
          settings={store.settings}
          save={(settings) => setStore((s) => updateSettings(s, settings))}
          close={() => setSettingsOpen(false)}
        />
      )}
      {deleting && (
        <Modal
          title="Apagar os dados deste navegador?"
          close={() => setDeleting(false)}
        >
          <div className="form">
            <p>
              Isso remove os registros e configurações das três fases. Exporte
              uma cópia antes se quiser mantê-los.
            </p>
            <button className="button secondary" onClick={download}>
              <ArrowDownToLine size={17} /> Exportar antes de apagar
            </button>
            <button
              className="button danger"
              onClick={() => {
                setStore(initialStore());
                setDeleting(false);
                setNotice("Os dados locais foram apagados.");
              }}
            >
              Apagar todos os dados
            </button>
          </div>
        </Modal>
      )}
    </div>
  );
}
