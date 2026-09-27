import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { BrandLogo } from "@/components/brand/brand-logo";
import { LoginForm } from "@/components/auth/login-form";
import { getBetaAccess } from "@/lib/auth/session";

export const metadata: Metadata = {
  title: "Entrar na beta | QuantIA",
  description: "Acesso por convite ao espaço de levantamento do QuantIA.",
  robots: { index: false, follow: false },
};

const notices: Record<string, string> = {
  expired:
    "Sua sessão terminou. Os dados locais foram removidos. Entre novamente para continuar.",
  logout: "Você saiu. O histórico e os escopos locais foram removidos.",
  storage:
    "Sua sessão foi encerrada, mas o navegador não permitiu remover os dados locais. Limpe os dados deste site antes de compartilhar o computador.",
  denied: "Esta conta não possui acesso à beta.",
};

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ reason?: string }>;
}) {
  const access = await getBetaAccess();
  if (access.authorized) redirect("/app");
  const { reason } = await searchParams;
  const notice = reason ? notices[reason] : undefined;

  return (
    <main className="page-container flex flex-1 flex-col items-center justify-center py-12">
      <Link href="/" aria-label="QuantIA — início" className="mb-8">
        <BrandLogo />
      </Link>
      <section
        className="w-full max-w-lg rounded-lg border bg-card p-6 sm:p-10"
        aria-labelledby="access-title"
      >
        <p className="text-xs font-semibold uppercase tracking-widest text-muted-foreground">
          Beta por convite
        </p>
        <h1
          id="access-title"
          className="mt-3 text-3xl font-semibold tracking-tight"
        >
          Seu espaço de conferência.
        </h1>
        <p className="mt-4 leading-7 text-muted-foreground">
          Entre com a conta convidada para revisar documentos e preparar seu
          levantamento.
        </p>
        {notice && (
          <p
            role="status"
            className="mt-5 rounded-md bg-muted p-3 text-sm leading-6"
          >
            {notice}
          </p>
        )}
        {access.status === 503 && (
          <p
            role="alert"
            className="mt-5 rounded-md bg-audit-surface p-3 text-sm text-audit"
          >
            O acesso à beta está temporariamente indisponível. Tente novamente
            mais tarde.
          </p>
        )}
        <LoginForm unavailable={access.status === 503} />
      </section>
      <Link
        href="/"
        className="mt-6 inline-flex min-h-11 items-center text-sm text-muted-foreground"
      >
        Voltar à apresentação
      </Link>
    </main>
  );
}
