import { useEffect, useRef, useState, type FormEvent } from "react";
import { ArrowRight, LogOut, ShieldCheck, X } from "lucide-react";
import App from "./App";
import { isAuthApiError } from "@neon/auth";
import { authClient, type AccountUser } from "./auth";

export default function AuthRoot() {
  const [user, setUser] = useState<AccountUser | null>(null);
  const [loading, setLoading] = useState(!!authClient);
  const [open, setOpen] = useState(false);
  const [signup, setSignup] = useState(false);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState("");
  const [resetInfo, setResetInfo] = useState(
    window.location.pathname === "/auth/reset-password",
  );
  const dialog = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    if (!authClient) return;
    let alive = true;
    authClient
      .getSession()
      .then(({ data }) => {
        if (alive)
          setUser(
            data?.user
              ? {
                  id: data.user.id,
                  name: data.user.name,
                  email: data.user.email,
                }
              : null,
          );
      })
      .catch(() => {})
      .finally(() => {
        if (alive) setLoading(false);
      });
    return () => {
      alive = false;
    };
  }, []);
  useEffect(() => {
    if (open || resetInfo) dialog.current?.showModal();
  }, [open, resetInfo]);
  const close = () => {
    if (pending) return;
    dialog.current?.close();
    setOpen(false);
    setResetInfo(false);
    setError("");
  };
  const submit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!authClient) return;
    setPending(true);
    setError("");
    const form = new FormData(e.currentTarget);
    try {
      const credentials = {
        email: String(form.get("email")).trim(),
        password: String(form.get("password")),
      };
      const result = signup
        ? await authClient.signUp.email({
            ...credentials,
            name: String(form.get("name")).trim(),
          })
        : await authClient.signIn.email(credentials);
      if (result.error) {
        setError(
          result.error.code === "INVALID_EMAIL_OR_PASSWORD"
            ? "Email ou senha incorretos."
            : signup
              ? "Não foi possível criar a conta. Confira os dados ou tente entrar."
              : "Não foi possível entrar. Confira email e senha.",
        );
        return;
      }
      const session = await authClient.getSession();
      if (!session.data?.user) {
        setError(
          "Não foi possível restaurar a sessão. Verifique se o navegador permite os cookies de autenticação.",
        );
        return;
      }
      setUser({
        id: session.data.user.id,
        name: session.data.user.name,
        email: session.data.user.email,
      });
      dialog.current?.close();
      setOpen(false);
    } catch (failure) {
      setError(
        isAuthApiError(failure) && failure.code === "invalid_credentials"
          ? "Email ou senha incorretos."
          : isAuthApiError(failure) && failure.status === 429
            ? "Muitas tentativas. Aguarde um pouco antes de tentar novamente."
            : "Não foi possível conectar. Tente novamente.",
      );
    } finally {
      setPending(false);
    }
  };
  const signout = async () => {
    if (!authClient) return;
    setPending(true);
    setError("");
    try {
      const result = await authClient.signOut();
      if (result.error) throw new Error();
      setUser(null);
      dialog.current?.close();
      setOpen(false);
    } catch {
      setError("Não foi possível sair. Tente novamente.");
    } finally {
      setPending(false);
    }
  };
  if (loading)
    return (
      <div className="account-loading" role="status">
        Abrindo seu espaço no Elo…
      </div>
    );
  return (
    <>
      <App
        key={user?.id ?? "local"}
        user={user}
        onAccount={authClient ? () => setOpen(true) : undefined}
      />
      {(open || resetInfo) && (
        <dialog
          ref={dialog}
          onCancel={(e) => {
            e.preventDefault();
            close();
          }}
        >
          <div className="modal-header">
            <h2>
              {resetInfo
                ? "Recuperar acesso"
                : user
                  ? "Sua conta Elo"
                  : signup
                    ? "Comece seu elo."
                    : "Seu espaço espera por você."}
            </h2>
            <button
              aria-label="Fechar conta"
              disabled={pending}
              onClick={close}
            >
              <X size={20} />
            </button>
          </div>
          {resetInfo ? (
            <div className="form">
              <p>
                A recuperação de senha por email ainda depende da configuração
                do remetente do Elo. Esta versão oferece cadastro e login para
                testes.
              </p>
              <button className="button secondary" onClick={close}>
                Continuar no modo local
              </button>
            </div>
          ) : user ? (
            <div className="form">
              <p>
                Você entrou como <strong>{user.name}</strong>.
              </p>
              <p className="form-hint">
                Salve os registros na conta pelo painel da página. Sair mantém
                uma cópia neste navegador, separada por conta.
              </p>
              {error && (
                <p role="alert" className="account-error">
                  {error}
                </p>
              )}
              <button
                className="button secondary"
                onClick={signout}
                disabled={pending}
              >
                <LogOut size={16} /> {pending ? "Saindo…" : "Sair da conta"}
              </button>
            </div>
          ) : (
            <form className="form" onSubmit={submit}>
              <p className="form-intro">
                Entre para guardar uma cópia dos seus registros na conta. O uso
                local continua disponível.
              </p>
              {signup && (
                <label>
                  Como podemos chamar você?
                  <input
                    name="name"
                    autoComplete="name"
                    required
                    maxLength={80}
                  />
                </label>
              )}
              <label>
                Email
                <input
                  name="email"
                  type="email"
                  autoComplete="email"
                  required
                  maxLength={254}
                />
              </label>
              <label>
                Senha
                <input
                  name="password"
                  type="password"
                  autoComplete={signup ? "new-password" : "current-password"}
                  minLength={signup ? 8 : undefined}
                  maxLength={128}
                  required
                />
              </label>
              {signup && (
                <p className="form-hint">
                  <ShieldCheck size={16} /> Ambiente de validação: use dados
                  fictícios de saúde. A conta é opcional.
                </p>
              )}
              {error && (
                <p role="alert" className="account-error">
                  {error}
                </p>
              )}
              <button
                className="button primary"
                disabled={pending}
                type="submit"
              >
                {pending
                  ? "Conectando…"
                  : signup
                    ? "Criar minha conta"
                    : "Entrar"}
                <ArrowRight size={16} />
              </button>
              <button
                className="text-button"
                disabled={pending}
                type="button"
                onClick={() => {
                  setSignup((v) => !v);
                  setError("");
                }}
              >
                {signup ? "Já tenho uma conta" : "Quero criar uma conta"}
              </button>
              <button
                className="text-button"
                disabled={pending}
                type="button"
                onClick={close}
              >
                Continuar apenas neste navegador
              </button>
            </form>
          )}
        </dialog>
      )}
    </>
  );
}
