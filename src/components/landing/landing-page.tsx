import Link from "next/link";
import { BrandLogo } from "@/components/brand/brand-logo";
import { Icon } from "@/components/ui/icon";
import { LandingMotion } from "@/components/landing/landing-motion";
import { ProductFigure } from "@/components/landing/product-figure";
import styles from "@/components/landing/landing.module.css";

function EntryLink({ quiet = false }: { quiet?: boolean }) {
  return (
    <Link
      href="/login"
      prefetch={false}
      className={quiet ? styles.textLink : styles.primaryAction}
    >
      Entrar <Icon name="arrow_forward" size={18} />
    </Link>
  );
}

function Hero() {
  return (
    <section className={styles.hero} aria-labelledby="hero-title">
      <div className={styles.heroGrid}>
        <div className={styles.heroCopy}>
          <p className={styles.eyebrow}>LEVANTAMENTO DE MATERIAIS · BETA</p>
          <h1 id="hero-title">
            Da prancha ao quantitativo <span>que você consegue conferir.</span>
          </h1>
          <p className={styles.heroDescription}>
            Envie documentos em PDF, revise os dados identificados, ajuste as
            premissas de obra e exporte um levantamento com memória de cálculo
            para apoiar sua conferência técnica.
          </p>
          <div className={styles.actions}>
            <a href="#como-funciona" className={styles.primaryAction}>
              Ver como funciona <Icon name="arrow_downward" size={18} />
            </a>
            <EntryLink quiet />
          </div>
          <p className={styles.heroNote}>
            Para engenheiros e profissionais que levantam, orçam e conferem.
          </p>
        </div>
        <div className={styles.heroVisual}>
          <div className={styles.drawingLabel} aria-hidden="true">
            <span>QUANTIA / VISÃO DO PRODUTO</span>
            <span>FIG. 01</span>
          </div>
          <ProductFigure capture="materials" hero />
          <p className={styles.visualNote}>
            <Icon name="calculate" size={20} />A origem do número faz parte do
            resultado.
          </p>
        </div>
      </div>
      <div className={styles.heroBottom}>
        <p>
          <Icon name="description" size={18} /> PDF{" "}
          <span aria-hidden="true">→</span> Revisão{" "}
          <span aria-hidden="true">→</span> Quantitativo
        </p>
        <span>Leitura assistida. Conferência profissional.</span>
      </div>
    </section>
  );
}

const WORKFLOW_STEPS = [
  {
    number: "01",
    icon: "upload_file",
    title: "Envie o que precisa levantar.",
    text: "Defina o escopo e envie uma prancha em PDF com informações legíveis e explícitas. O levantamento começa no documento.",
  },
  {
    number: "02",
    icon: "fact_check",
    title: "Revise antes de seguir.",
    text: "Confira ambientes, áreas e alertas. Ajuste os dados identificados e as premissas para o contexto da sua obra.",
  },
  {
    number: "03",
    icon: "table_view",
    title: "Confira. Depois, exporte.",
    text: "Consulte a memória de cálculo e leve os quantitativos para Excel, CSV ou JSON. Para PDF, use a impressão do navegador.",
  },
];

function Workflow() {
  return (
    <section
      id="como-funciona"
      className={styles.section}
      aria-labelledby="workflow-title"
    >
      <div className={styles.sectionHeading} data-reveal>
        <p className={styles.eyebrow}>01 / DO DOCUMENTO À CONFERÊNCIA</p>
        <h2 id="workflow-title">
          Menos transcrição.
          <br />
          Mais espaço para o seu critério.
        </h2>
        <p>
          O trabalho não termina quando um número aparece. O QuantIA organiza a
          leitura inicial para você dedicar atenção ao que precisa ser
          conferido.
        </p>
      </div>
      <ol className={styles.steps}>
        {WORKFLOW_STEPS.map((step) => (
          <li key={step.number} data-reveal>
            <div className={styles.stepHeader}>
              <span>{step.number}</span>
              <Icon name={step.icon} size={28} />
            </div>
            <h3>{step.title}</h3>
            <p>{step.text}</p>
          </li>
        ))}
      </ol>
    </section>
  );
}

function ProductContext() {
  return (
    <section
      id="produto"
      className={styles.productSection}
      aria-labelledby="product-title"
    >
      <div className={styles.sectionHeading} data-reveal>
        <p className={styles.eyebrow}>02 / POR DENTRO DO QUANTIA</p>
        <h2 id="product-title">Um levantamento aberto à revisão.</h2>
        <p>
          Do escopo à memória de cálculo, cada etapa ajuda a entender o
          resultado antes de levá-lo para a obra.
        </p>
      </div>
      <div className={styles.productRow} data-reveal>
        <div className={styles.productCopy}>
          <span className={styles.sectionIndex}>A / PREPARAR</span>
          <h3>
            O ponto de partida
            <br />é o seu escopo.
          </h3>
          <p>
            Escolha um modelo pronto ou selecione os itens relevantes. Assim,
            você começa pelo que faz sentido conferir naquele projeto.
          </p>
          <p className={styles.detailNote}>
            <Icon name="tune" size={20} /> Escopo definido antes do
            processamento.
          </p>
        </div>
        <ProductFigure capture="entry" />
      </div>
      <div className={styles.reviewRow} data-reveal>
        <div className={styles.mobileFigure}>
          <ProductFigure capture="review" />
        </div>
        <div className={styles.productCopy}>
          <span className={styles.sectionIndex}>B / CONFERIR</span>
          <h3>
            Os números à vista.
            <br />O julgamento com você.
          </h3>
          <p>
            Revise ambientes e áreas, ajuste premissas e acompanhe o recálculo.
            Os alertas indicam pontos de atenção para a sua conferência.
          </p>
          <div className={styles.reviewDetail}>
            <Icon name="manage_search" size={24} />
            <div>
              <h4>Entenda de onde veio.</h4>
              <p>
                Consulte fórmulas, grandezas, perdas, referências e páginas
                quando disponíveis na memória de cálculo.
              </p>
            </div>
          </div>
          <div className={styles.reviewDetail}>
            <Icon name="file_download" size={24} />
            <div>
              <h4>Leve a conferência adiante.</h4>
              <p>
                Exporte o levantamento para trabalhar na sua planilha. Os
                arquivos contêm quantitativos, sem preços ou fechamento
                monetário.
              </p>
            </div>
          </div>
          <p className={styles.experimental}>
            Valores derivados são experimentais: usam premissas e aproximações
            paramétricas, que precisam ser conferidas para cada projeto.
          </p>
        </div>
      </div>
    </section>
  );
}

function TrustAndLimits() {
  return (
    <section
      id="limites"
      className={styles.trustSection}
      aria-labelledby="trust-title"
    >
      <div className={styles.trustIntro} data-reveal>
        <p className={styles.eyebrow}>03 / CLAREZA TAMBÉM É PRECISÃO</p>
        <h2 id="trust-title">
          Uma ferramenta de apoio.
          <br />A responsabilidade continua profissional.
        </h2>
        <p>
          Os resultados precisam ser conferidos pelo profissional responsável
          antes de qualquer compra, orçamento ou decisão de obra.
        </p>
      </div>
      <div className={styles.trustGrid}>
        <article data-reveal>
          <Icon name="description" size={24} />
          <h3>A qualidade começa no documento.</h3>
          <p>
            A leitura depende de informações explícitas e legíveis. Dados
            ausentes, pranchas complexas e ambiguidades podem exigir correções.
          </p>
        </article>
        <article data-reveal>
          <Icon name="rule" size={24} />
          <h3>O escopo tem limites.</h3>
          <p>
            A beta não cobre todas as disciplinas nem entrega um orçamento
            completo. Combinar documentos de disciplinas complementares é
            experimental.
          </p>
        </article>
        <article data-reveal>
          <Icon name="privacy_tip" size={24} />
          <h3>Saiba como seus dados são usados.</h3>
          <p>
            O PDF é enviado a um serviço externo de leitura. O histórico de
            resultados fica neste navegador, sem sincronização entre
            dispositivos, e é removido ao sair ou expirar a sessão.
          </p>
        </article>
      </div>
    </section>
  );
}

export function LandingPage() {
  return (
    <div className={styles.landing} id="topo">
      <a href="#conteudo" className={styles.skipLink}>
        Ir para o conteúdo
      </a>
      <header className={styles.header}>
        <div className={styles.navInner}>
          <Link href="/" aria-label="QuantIA — início">
            <BrandLogo inverse />
          </Link>
          <nav aria-label="Navegação principal">
            <a href="#como-funciona">Como funciona</a>
            <a href="#produto">O produto</a>
            <a href="#limites">Limites</a>
          </nav>
          <EntryLink quiet />
        </div>
      </header>
      <main id="conteudo" tabIndex={-1}>
        <Hero />
        <LandingMotion>
          <Workflow />
          <ProductContext />
          <TrustAndLimits />
          <section
            className={styles.closing}
            aria-labelledby="beta-title"
            data-reveal
          >
            <div>
              <p className={styles.eyebrow}>BETA POR CONVITE</p>
              <h2 id="beta-title">
                O próximo passo começa
                <br />
                com uma boa conferência.
              </h2>
              <p>
                O QuantIA está em avaliação com profissionais convidados. Se
                você recebeu acesso, entre para começar. O cadastro público
                ainda não está disponível.
              </p>
            </div>
            <EntryLink />
          </section>
        </LandingMotion>
      </main>
      <footer className={styles.footer}>
        <BrandLogo />
        <p>Apoio ao levantamento. Espaço para o seu critério.</p>
        <a href="#topo">
          Voltar ao início <Icon name="arrow_upward" size={16} />
        </a>
      </footer>
    </div>
  );
}
