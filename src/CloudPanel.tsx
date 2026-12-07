import { useEffect, useState } from "react";
import {
  Cloud,
  CloudDownload,
  CloudUpload,
  Copy,
  RefreshCw,
} from "lucide-react";
import { accountToken, type AccountUser } from "./auth";
import { initialStore, readStore, STORAGE_KEY, type Store } from "./domain";
import { snapshotSchema } from "./snapshot";
type Remote = {
  store: Store | null;
  revision: number;
  updatedAt: string | null;
};
export default function CloudPanel({
  user,
  store,
  restore,
}: {
  user: AccountUser;
  store: Store;
  restore: (value: Store) => void;
}) {
  const revisionKey = `elo.cloud-revision.${user.id}`;
  const [remote, setRemote] = useState<Remote | null>(null);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("Consultando sua conta…");
  const [error, setError] = useState(false);
  const [confirm, setConfirm] = useState(false);
  const [saved, setSaved] = useState("");
  const [localRevision, setLocalRevision] = useState<number>(() => {
    try {
      return Number(localStorage.getItem(revisionKey) || 0);
    } catch {
      return 0;
    }
  });
  const guest = (() => {
    try {
      return readStore(localStorage.getItem(STORAGE_KEY));
    } catch {
      return initialStore();
    }
  })();
  async function request(method = "GET", body?: Store, revision?: number) {
    const token = await accountToken();
    const response = await fetch("/api/state", {
      method,
      headers: {
        Authorization: `Bearer ${token}`,
        ...(body
          ? { "Content-Type": "application/json", "If-Match": String(revision) }
          : {}),
      },
      body: body ? JSON.stringify(body) : undefined,
      cache: "no-store",
      signal: AbortSignal.timeout(15000),
    });
    if (!response.ok)
      throw new Error(
        response.status === 409
          ? "A conta foi atualizada em outro lugar. Busque a versão atual antes de salvar."
          : response.status === 401
            ? "Sua sessão expirou. Entre novamente."
            : response.status === 400
              ? "Há um registro inválido. Exporte uma cópia e confira os dados."
              : "Não foi possível acessar a conta. Sua cópia neste navegador foi mantida.",
      );
    return response.json();
  }
  async function refresh() {
    setBusy(true);
    setError(false);
    try {
      const result = await request();
      setRemote(result);
      setMessage(
        result.store
          ? `${result.store.entries.length} registros na conta. Última gravação: ${new Date(result.updatedAt).toLocaleString("pt-BR")}.`
          : "Sua conta ainda não tem registros salvos.",
      );
    } catch (e) {
      setError(true);
      setMessage((e as Error).message);
    } finally {
      setBusy(false);
    }
  }
  useEffect(() => {
    void refresh();
  }, []);
  function remember(revision: number) {
    localStorage.setItem(revisionKey, String(revision));
    setLocalRevision(revision);
  }
  async function save() {
    if (!remote || remote.revision !== localRevision) return;
    setBusy(true);
    setError(false);
    try {
      const result = await request("PUT", store, localRevision);
      remember(result.revision);
      setRemote({ ...result, store });
      setSaved(JSON.stringify(store));
      setMessage("Cópia salva na sua conta.");
    } catch (e) {
      setError(true);
      setMessage((e as Error).message);
    } finally {
      setBusy(false);
    }
  }
  async function load() {
    setBusy(true);
    setError(false);
    try {
      const current: Remote = await request();
      if (current.store && !snapshotSchema.safeParse(current.store).success)
        throw new Error(
          "A cópia da conta não tem um formato compatível. Seus dados locais foram mantidos.",
        );
      setRemote(current);
      remember(current.revision);
      const next = current.store ?? initialStore();
      restore(next);
      setSaved(JSON.stringify(next));
      setConfirm(false);
      setMessage("Cópia da conta carregada neste navegador.");
    } catch (e) {
      setError(true);
      setMessage((e as Error).message);
    } finally {
      setBusy(false);
    }
  }
  const conflict = remote && remote.revision !== localRevision;
  return (
    <section className="cloud-panel card" aria-label="Registros na conta">
      <div className="cloud-heading">
        <Cloud size={20} />
        <div>
          <strong>Seu elo também na conta</strong>
          <p>
            Olá, {user.name}. A gravação é manual: use “Salvar na conta” depois
            de alterar seus registros.
          </p>
        </div>
      </div>
      <p className={error ? "account-error" : "cloud-message"} role="status">
        {message}
      </p>
      {saved && saved !== JSON.stringify(store) && (
        <p className="cloud-message">
          Há alterações neste navegador que ainda não foram salvas na conta.
        </p>
      )}
      {conflict && (
        <p className="account-error">
          A conta tem outra revisão. Exporte sua cópia local pelo histórico e
          carregue a versão da conta antes de continuar.
        </p>
      )}
      <div className="cloud-actions">
        <button
          className="button primary"
          disabled={busy || !remote || !!conflict}
          onClick={save}
        >
          <CloudUpload size={16} />
          {busy ? "Aguarde…" : "Salvar na conta"}
        </button>
        <button
          className="button secondary"
          disabled={busy || !remote}
          onClick={() => setConfirm(true)}
        >
          <CloudDownload size={16} />
          Carregar da conta
        </button>
        <button
          className="icon-button"
          aria-label="Consultar versão da conta"
          disabled={busy}
          onClick={refresh}
        >
          <RefreshCw size={17} />
        </button>
      </div>
      {confirm && (
        <div className="cloud-confirm">
          <p>
            Carregar substitui a cópia desta conta neste navegador, incluindo o
            cronômetro. Exporte antes pelo histórico se quiser preservar
            alterações locais.
          </p>
          <button className="button secondary" disabled={busy} onClick={load}>
            Confirmar carregamento
          </button>
          <button
            className="text-button"
            disabled={busy}
            onClick={() => setConfirm(false)}
          >
            Cancelar
          </button>
        </div>
      )}
      {guest.entries.length > 0 && (
        <button
          className="text-button guest-import"
          disabled={busy}
          onClick={() => {
            const ids = new Set(store.entries.map((e) => e.id));
            restore({
              ...store,
              entries: [
                ...store.entries,
                ...guest.entries.filter((e) => !ids.has(e.id)),
              ],
            });
            setMessage(
              "Registros locais copiados para este espaço. Clique em Salvar na conta para enviá-los.",
            );
          }}
        >
          <Copy size={15} />
          Copiar {guest.entries.length} registros do modo local
        </button>
      )}
    </section>
  );
}
