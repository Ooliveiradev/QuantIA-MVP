import { BrandLogo } from "@/components/brand/brand-logo";
import { DataValue } from "@/components/brand/data-value";
import { StatusBadge } from "@/components/brand/status-badge";
import { Icon } from "@/components/ui/icon";

const sampleRows = [
  { ambiente: "Sala de estar", area: 24.5, status: "Conferir área" },
  { ambiente: "Cozinha", area: 12.8, status: "Revisado" },
  { ambiente: "Banheiro", area: 5.2, status: "Revisado" },
] as const;

function SectionHeading({
  eyebrow,
  title,
  description,
}: {
  eyebrow: string;
  title: string;
  description: string;
}) {
  return (
    <header className="mb-6 max-w-2xl">
      <p className="mb-2 text-xs font-semibold uppercase tracking-[0.18em] text-muted-foreground">
        {eyebrow}
      </p>
      <h2 className="font-heading text-2xl font-semibold tracking-tight sm:text-3xl">
        {title}
      </h2>
      <p className="mt-2 text-sm leading-6 text-muted-foreground">
        {description}
      </p>
    </header>
  );
}

function Shell({ children }: { children: React.ReactNode }) {
  return (
    <div className="overflow-hidden rounded-lg border border-border bg-card shadow-sm">
      {children}
    </div>
  );
}

function PreviewHeader({ label }: { label: string }) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border px-5 py-4 sm:px-8">
      <BrandLogo />
      <span className="text-xs font-medium text-muted-foreground">{label}</span>
    </div>
  );
}

function UploadExample({ state }: { state: "empty" | "loading" | "error" }) {
  const content = {
    empty: {
      icon: "upload_file",
      heading: "Envie uma prancha em PDF",
      detail:
        "Escolha um arquivo legível, até 10 MB. Confira o escopo antes de processar.",
    },
    loading: {
      icon: "progress_activity",
      heading: "Lendo o documento",
      detail:
        "Aguarde. Você poderá revisar os dados identificados antes de usar o levantamento.",
    },
    error: {
      icon: "error",
      heading: "Não foi possível ler o PDF",
      detail: "Verifique se o arquivo abre normalmente e tente novamente.",
    },
  }[state];

  return (
    <div
      className={`rounded-lg border-2 border-dashed p-6 text-center sm:p-8 ${state === "error" ? "border-destructive bg-error-surface" : "border-border bg-muted/40"}`}
    >
      <Icon
        name={content.icon}
        size={28}
        className={
          state === "error" ? "text-destructive" : "text-muted-foreground"
        }
      />
      <p className="mt-2 font-semibold">{content.heading}</p>
      <p className="mx-auto mt-1 max-w-md text-sm leading-5 text-muted-foreground">
        {content.detail}
      </p>
      {state === "loading" && (
        <p
          role="status"
          className="mt-4 text-xs font-medium text-muted-foreground"
        >
          Processamento em curso
        </p>
      )}
      {state === "error" && (
        <p className="mt-4 text-xs font-medium text-destructive">
          Estado de erro · ação: tentar novamente
        </p>
      )}
    </div>
  );
}

function AppEntryReference() {
  return (
    <section aria-labelledby="entry-heading">
      <SectionHeading
        eyebrow="01 / Aplicativo"
        title="Entrada e envio"
        description="A ordem de leitura é escopo, documento, processamento e revisão. Os estados vazios, em curso e de erro conservam a mesma estrutura."
      />
      <Shell>
        <PreviewHeader label="Área de trabalho · referência" />
        <div className="grid gap-6 p-5 lg:grid-cols-[minmax(0,1fr)_16rem] sm:p-8">
          <div>
            <h3
              id="entry-heading"
              className="font-heading text-xl font-semibold"
            >
              Inicie um levantamento
            </h3>
            <p className="mt-1 max-w-xl text-sm leading-6 text-muted-foreground">
              Selecione os itens que deseja conferir e envie o documento
              autorizado.
            </p>
            <div className="mt-6">
              <UploadExample state="empty" />
            </div>
          </div>
          <aside className="rounded-lg border border-border bg-muted/50 p-5">
            <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
              Escopo selecionado
            </p>
            <p className="mt-3 font-semibold">Revestimentos</p>
            <p className="mt-1 text-sm leading-5 text-muted-foreground">
              3 itens para levantar. Ajuste o escopo antes de enviar.
            </p>
            <span className="mt-5 inline-flex items-center gap-2 text-sm font-medium text-primary">
              <Icon name="tune" size={18} />
              Personalizar escopo
            </span>
          </aside>
        </div>
      </Shell>
      <div className="mt-4 grid gap-4 md:grid-cols-2">
        <UploadExample state="loading" />
        <UploadExample state="error" />
      </div>
    </section>
  );
}

function ResultsReference() {
  return (
    <section aria-labelledby="results-heading">
      <SectionHeading
        eyebrow="02 / Aplicativo"
        title="Resultados e auditoria"
        description="Alertas aparecem antes da tabela e nunca dependem apenas de cor. As quantidades usam dígitos tabulares e unidade explícita."
      />
      <Shell>
        <PreviewHeader label="Revisão · referência" />
        <div className="space-y-5 p-5 sm:p-8">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div>
              <h3
                id="results-heading"
                className="font-heading text-xl font-semibold"
              >
                Revise o levantamento
              </h3>
              <p className="mt-1 text-sm text-muted-foreground">
                Demonstração com dados fictícios
              </p>
            </div>
            <StatusBadge tone="audit">1 item para conferir</StatusBadge>
          </div>
          <div className="rounded-lg border border-audit/40 bg-audit-surface p-4 text-sm text-audit">
            <div className="flex items-start gap-2">
              <Icon name="warning" size={20} />
              <div>
                <strong>Confira a área da sala de estar</strong>
                <p className="mt-1 leading-5">
                  A área deve ser comparada com a prancha antes da exportação.
                </p>
              </div>
            </div>
          </div>
          <div className="grid gap-3 sm:grid-cols-3">
            <div className="rounded-lg border border-border p-4">
              <p className="text-xs text-muted-foreground">Ambientes</p>
              <p className="mt-1 text-xl font-semibold">
                <DataValue value={3} unit="ambientes" />
              </p>
            </div>
            <div className="rounded-lg border border-border p-4">
              <p className="text-xs text-muted-foreground">
                Área total informada
              </p>
              <p className="mt-1 text-xl font-semibold">
                <DataValue value={42.5} unit="m²" />
              </p>
            </div>
            <div className="rounded-lg border border-border p-4">
              <p className="text-xs text-muted-foreground">Estado da revisão</p>
              <div className="mt-2">
                <StatusBadge tone="neutral">Aguardando conferência</StatusBadge>
              </div>
            </div>
          </div>
          <p className="text-xs text-muted-foreground sm:hidden">
            Deslize a tabela para ver o estado de cada ambiente.
          </p>
          <div
            className="overflow-x-auto rounded-lg border border-border"
            role="region"
            aria-label="Tabela de ambientes da demonstração, rolável horizontalmente"
            tabIndex={0}
          >
            <table className="technical-table w-full min-w-[34rem]">
              <caption className="sr-only">Ambientes da demonstração</caption>
              <thead>
                <tr>
                  <th scope="col">Ambiente</th>
                  <th scope="col">Área</th>
                  <th scope="col">Estado</th>
                </tr>
              </thead>
              <tbody>
                {sampleRows.map((row) => (
                  <tr key={row.ambiente}>
                    <td>{row.ambiente}</td>
                    <td>
                      <DataValue value={row.area} unit="m²" />
                    </td>
                    <td>
                      <StatusBadge
                        tone={row.status === "Revisado" ? "success" : "audit"}
                      >
                        {row.status}
                      </StatusBadge>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </Shell>
    </section>
  );
}

function LoginReference() {
  return (
    <section aria-labelledby="login-heading">
      <SectionHeading
        eyebrow="03 / Acesso beta"
        title="Entrada por convite"
        description="Referência visual para a futura rota de login. O formulário só será funcional quando a autorização do servidor estiver pronta."
      />
      <div className="blueprint-panel rounded-lg border border-[#334155] p-5 sm:p-10">
        <div className="mx-auto max-w-sm rounded-lg border border-[#64748b] bg-[#1e293b] p-6 text-[#f8fafc]">
          <BrandLogo inverse />
          <h3
            id="login-heading"
            className="mt-8 font-heading text-xl font-semibold"
          >
            Acesse sua área de trabalho
          </h3>
          <p className="mt-2 text-sm leading-5 text-[#b8c5d4]">
            Beta por convite. Use as credenciais fornecidas pelo responsável.
          </p>
          <div className="mt-6 space-y-4">
            <div>
              <p className="text-sm font-medium">E-mail</p>
              <div className="mt-2 h-10 rounded-md border border-[#64748b] bg-[#0b1120]" />
            </div>
            <div>
              <p className="text-sm font-medium">Senha</p>
              <div className="mt-2 h-10 rounded-md border border-[#64748b] bg-[#0b1120]" />
            </div>
            <div className="flex h-10 items-center justify-center rounded-md bg-[#e2e8f0] text-sm font-medium text-[#0b1120]">
              Entrar
            </div>
          </div>
          <p className="mt-5 text-xs text-[#b8c5d4]">
            Estados previstos: carregando, credenciais inválidas e acesso não
            autorizado.
          </p>
          <div className="mt-4 flex items-start gap-2 rounded-md border border-[#ff929a] bg-[#49232d] p-3 text-xs leading-5 text-[#ffb0b5]">
            <Icon name="error" size={16} />
            <p>
              Exemplo de erro: credenciais inválidas. Confira os dados e tente
              novamente.
            </p>
          </div>
        </div>
      </div>
    </section>
  );
}

function HeroReference() {
  return (
    <section aria-labelledby="hero-heading">
      <SectionHeading
        eyebrow="04 / Landing"
        title="Apresentação pública"
        description="O texto aprovado pela auditoria de produto define a promessa. A área de demonstração usa dados sintéticos e rótulo persistente."
      />
      <div className="blueprint-panel overflow-hidden rounded-lg border border-[#334155] p-6 sm:p-10">
        <BrandLogo inverse />
        <div className="mt-10 grid items-center gap-10 lg:grid-cols-2">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.2em] text-[#b8c5d4]">
              Levantamento técnico · beta por convite
            </p>
            <h3
              id="hero-heading"
              className="mt-4 max-w-xl font-heading text-3xl font-semibold tracking-tight text-[#f8fafc] sm:text-5xl"
            >
              Da prancha ao quantitativo que você consegue conferir.
            </h3>
            <p className="mt-5 max-w-xl text-sm leading-7 text-[#b8c5d4]">
              Envie documentos em PDF, revise os dados identificados, ajuste as
              premissas de obra e exporte um levantamento com memória de cálculo
              para apoiar sua conferência técnica.
            </p>
            <p className="mt-4 text-xs leading-5 text-[#b8c5d4]">
              Os resultados precisam ser conferidos pelo profissional
              responsável antes de qualquer decisão de obra.
            </p>
            <div className="mt-7 flex flex-wrap gap-3">
              <span className="rounded-md bg-[#e2e8f0] px-4 py-2 text-sm font-medium text-[#0b1120]">
                Ver como funciona
              </span>
              <span className="rounded-md border border-[#94a3b8] px-4 py-2 text-sm font-medium text-[#f8fafc]">
                Entrar
              </span>
            </div>
          </div>
          <div className="rounded-lg border border-[#64748b] bg-[#1e293b] p-4">
            <p className="mb-4 text-xs font-semibold uppercase tracking-wider text-[#b8c5d4]">
              Demonstração com dados fictícios
            </p>
            <div className="grid gap-2">
              <div className="rounded-md border border-[#64748b] bg-[#0b1120] p-4">
                <p className="text-xs text-[#b8c5d4]">
                  Sala de estar · área informada
                </p>
                <p className="mt-1 font-mono text-xl tabular-nums text-[#f8fafc]">
                  24,50 <span className="text-sm text-[#b8c5d4]">m²</span>
                </p>
              </div>
              <div className="rounded-md border border-[#64748b] bg-[#0b1120] p-4">
                <p className="text-xs text-[#b8c5d4]">Conferência</p>
                <p className="mt-1 flex items-center gap-2 text-sm font-medium text-[#fbbf49]">
                  <Icon name="warning" size={18} />
                  Área a revisar
                </p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

export function DesignReference() {
  return (
    <div className="page-container space-y-16 py-12 sm:py-16">
      <header className="border-b border-border pb-8">
        <p className="text-xs font-semibold uppercase tracking-[0.2em] text-muted-foreground">
          QuantIA / Issue 150
        </p>
        <h1 className="mt-2 font-heading text-3xl font-semibold tracking-tight sm:text-4xl">
          Referências de interface
        </h1>
        <p className="reading-container mt-3 text-sm leading-6 text-muted-foreground">
          Layouts estáticos para revisar linguagem visual em desktop e celular.
          Todos os dados mostrados são fictícios; nenhum controle nesta página
          envia arquivos ou autentica usuários.
        </p>
      </header>
      <AppEntryReference />
      <ResultsReference />
      <LoginReference />
      <HeroReference />
    </div>
  );
}
