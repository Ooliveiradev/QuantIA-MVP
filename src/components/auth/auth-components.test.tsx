// @vitest-environment happy-dom
import {
  act,
  cleanup,
  fireEvent,
  render,
  screen,
} from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { LoginForm } from "@/components/auth/login-form";
import { SessionControls } from "@/components/auth/session-controls";

const firebase = vi.hoisted(() => ({
  signIn: vi.fn(),
  token: vi.fn(),
  signOut: vi.fn(),
  setPersistence: vi.fn(),
}));
vi.mock("@/lib/firebase/client", () => ({ getFirebaseApp: () => ({}) }));
vi.mock("firebase/auth", () => ({
  getAuth: () => ({}),
  inMemoryPersistence: {},
  setPersistence: firebase.setPersistence,
  signInWithEmailAndPassword: firebase.signIn,
  signOut: firebase.signOut,
}));

const mocks = vi.hoisted(() => ({ clear: vi.fn(() => true), notify: vi.fn() }));
vi.mock("@/lib/auth/local-data", () => ({
  clearLocalProjectData: mocks.clear,
  notifyOtherTabs: mocks.notify,
  LOGOUT_EVENT_KEY: "quantia_logout",
}));

let navigate: ReturnType<typeof vi.spyOn>;
beforeEach(() => {
  vi.clearAllMocks();
  mocks.clear.mockReturnValue(true);
  firebase.token.mockResolvedValue("firebase-id-token");
  firebase.signIn.mockResolvedValue({ user: { getIdToken: firebase.token } });
  firebase.signOut.mockResolvedValue(undefined);
  navigate = vi.spyOn(window.location, "replace").mockImplementation(() => {});
  vi.stubGlobal("fetch", vi.fn().mockResolvedValue({ ok: true, status: 200 }));
});
afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
  vi.useRealTimers();
});

async function submitLogin() {
  fireEvent.change(screen.getByLabelText("E-mail"), {
    target: { value: "beta@example.test" },
  });
  fireEvent.change(screen.getByLabelText("Senha"), {
    target: { value: "synthetic-password" },
  });
  await act(async () => {
    fireEvent.submit(
      screen.getByRole("button", { name: "Entrar" }).closest("form")!,
    );
  });
}

describe("formulário de acesso", () => {
  it("permite mostrar e ocultar a senha sem perder o valor ou enviar o formulário", () => {
    render(<LoginForm />);
    const password = screen.getByLabelText("Senha") as HTMLInputElement;
    fireEvent.change(password, { target: { value: "synthetic-password" } });

    expect(password.type).toBe("password");
    fireEvent.click(screen.getByRole("button", { name: "Mostrar senha" }));
    expect(password.type).toBe("text");
    expect(password.value).toBe("synthetic-password");
    expect(
      screen
        .getByRole("button", { name: "Ocultar senha" })
        .getAttribute("aria-pressed"),
    ).toBe("true");

    fireEvent.click(screen.getByRole("button", { name: "Ocultar senha" }));
    expect(password.type).toBe("password");
    expect(password.value).toBe("synthetic-password");
    expect(fetch).not.toHaveBeenCalled();
  });

  it("troca apenas o ID token no POST após autenticar no Firebase", async () => {
    render(<LoginForm />);
    await submitLogin();
    expect(fetch).toHaveBeenCalledWith(
      "/api/auth/login",
      expect.objectContaining({
        method: "POST",
        body: JSON.stringify({ idToken: "firebase-id-token" }),
      }),
    );
    expect(mocks.clear).toHaveBeenCalledOnce();
    expect(firebase.signIn).toHaveBeenCalledWith(
      {},
      "beta@example.test",
      "synthetic-password",
    );
    expect(firebase.signOut).toHaveBeenCalled();
    expect(navigate).toHaveBeenCalledWith("/app");
  });
  it("mantém o erro do servidor visível e permite tentar de novo", async () => {
    vi.mocked(fetch).mockResolvedValueOnce({
      ok: false,
      json: async () => ({ message: "Dados ou acesso inválidos." }),
    } as Response);
    render(<LoginForm />);
    await submitLogin();
    expect(screen.getByRole("alert").textContent).toContain(
      "Dados ou acesso inválidos.",
    );
    expect(navigate).not.toHaveBeenCalled();
    expect(
      (screen.getByRole("button", { name: "Entrar" }) as HTMLButtonElement)
        .disabled,
    ).toBe(false);
  });
  it("informa falha de rede sem perder o formulário", async () => {
    vi.mocked(fetch).mockRejectedValueOnce(new Error("offline"));
    render(<LoginForm />);
    await submitLogin();
    expect(screen.getByRole("alert").textContent).toContain("conexão");
  });
  it("não abre sessão com dados privados anteriores que não puderam ser removidos", async () => {
    mocks.clear.mockReturnValue(false);
    render(<LoginForm />);
    await submitLogin();
    expect(fetch).not.toHaveBeenCalled();
    expect(navigate).not.toHaveBeenCalled();
    expect(screen.getByRole("alert").textContent).toContain("sessão anterior");
  });
  it("não oferece submissão quando a configuração está indisponível", () => {
    render(<LoginForm unavailable />);
    expect(
      (screen.getByRole("button", { name: "Entrar" }) as HTMLButtonElement)
        .disabled,
    ).toBe(true);
  });
});

describe("controles da sessão", () => {
  it("limpa dados, avisa outras abas e sai com navegação completa", async () => {
    render(<SessionControls />);
    await act(async () => {
      fireEvent.click(screen.getByRole("button", { name: /Sair e limpar/ }));
    });
    expect(fetch).toHaveBeenCalledWith("/api/auth/logout", { method: "POST" });
    expect(mocks.notify).toHaveBeenCalled();
    expect(navigate).toHaveBeenCalledWith("/login?reason=logout");
  });
  it("limpa dados ao detectar expiração no foco e cancela listeners ao desmontar", async () => {
    const { unmount } = render(<SessionControls />);
    await act(async () => {});
    vi.mocked(fetch).mockResolvedValueOnce({ status: 401 } as Response);
    await act(async () => {
      window.dispatchEvent(new Event("focus"));
    });
    expect(navigate).toHaveBeenCalledWith("/login?reason=expired");
    unmount();
    vi.mocked(fetch).mockClear();
    window.dispatchEvent(new Event("focus"));
    expect(fetch).not.toHaveBeenCalled();
  });
  it("recebe logout de outra aba e informa bloqueio de storage", async () => {
    mocks.clear.mockReturnValue(false);
    render(<SessionControls />);
    await act(async () => {
      window.dispatchEvent(
        new StorageEvent("storage", { key: "quantia_logout", newValue: "1" }),
      );
    });
    expect(navigate).toHaveBeenCalledWith("/login?reason=storage");
  });
  it("não confunde rede indisponível com sessão revogada", async () => {
    vi.mocked(fetch).mockRejectedValue(new Error("offline"));
    render(<SessionControls />);
    await act(async () => {});
    expect(navigate).not.toHaveBeenCalled();
    await act(async () => {
      fireEvent.click(screen.getByRole("button", { name: /Sair e limpar/ }));
    });
    expect(screen.getByRole("alert").textContent).toContain(
      "Não foi possível sair",
    );
    expect(mocks.clear).not.toHaveBeenCalled();
  });
});

it("não perde uma verificação de foco recebida enquanto a anterior ainda está em curso", async () => {
  let resolveFirst: (response: Response) => void;
  vi.mocked(fetch)
    .mockImplementationOnce(
      () =>
        new Promise<Response>((resolve) => {
          resolveFirst = resolve;
        }),
    )
    .mockResolvedValueOnce({ status: 401 } as Response);
  render(<SessionControls />);
  await act(async () => {
    window.dispatchEvent(new Event("focus"));
    resolveFirst!({ status: 200 } as Response);
  });
  expect(fetch).toHaveBeenCalledTimes(2);
  expect(navigate).toHaveBeenCalledWith("/login?reason=expired");
});

it("não coloca senha na URL mesmo se o JavaScript estiver desativado", () => {
  render(<LoginForm />);
  const form = screen.getByRole("button", { name: "Entrar" }).closest("form")!;
  expect(form.getAttribute("method")).toBe("post");
  expect(form.getAttribute("action")).toBeNull();
});
