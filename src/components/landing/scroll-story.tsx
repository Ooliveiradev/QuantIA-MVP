import { Icon } from "@/components/ui/icon";
import styles from "@/components/landing/story.module.css";

const chapters = [
  {
    id: "origem",
    number: "01",
    label: "LER",
    icon: "description",
    title: "Todo número começa em algum lugar.",
    text: "Uma prancha, um ambiente, uma informação explícita. A IA organiza o que está escrito no PDF. Não mede pela escala visual nem preenche o que falta.",
    note: "O documento é a origem. A leitura é assistida.",
  },
  {
    id: "revisao",
    number: "02",
    label: "REVISAR",
    icon: "fact_check",
    title: "O olhar que decide é o seu.",
    text: "Confira ambientes, áreas e alertas. Ajuste os dados identificados e escolha as premissas adequadas à obra antes de seguir com o levantamento.",
    note: "Dados legíveis. Premissas visíveis. Decisão profissional.",
  },
  {
    id: "calculo",
    number: "03",
    label: "CONFERIR",
    icon: "calculate",
    title: "Um resultado com caminho de volta.",
    text: "O código determinístico calcula quantidades e perdas. A memória de cálculo permite refazer o caminho até os dados e as premissas. Depois da conferência, exporte para Excel, CSV ou JSON.",
    note: "Exemplo ilustrativo: 20 m² × 1,10 = 22 m² de revestimento.",
  },
];

/** Decorative illustration: all meaningful information also appears in the chapters. */
function StoryDrawing() {
  return (
    <div className={styles.stage} aria-hidden="true" data-story-stage>
      <div className={styles.stageHeader}>
        <span>QUANTIA / CADERNO DE CONFERÊNCIA</span>
        <span>01—03</span>
      </div>
      <div className={styles.canvas}>
        <div className={styles.plan} data-story-plan>
          <svg viewBox="0 0 520 380" fill="none" focusable="false">
            <path
              d="M80 65H440V315H80Z M290 65V185H440 M80 225H180 M230 225H290V315 M290 185V225"
              stroke="#b8c5d4"
              strokeWidth="3"
            />
            <path
              d="M180 225v-50a50 50 0 0 1 50 50 M290 185h-50a50 50 0 0 1 50-50"
              stroke="#7892aa"
            />
            <path
              d="M95 50H425 M65 80V300"
              stroke="#6ee7b7"
              strokeDasharray="3 5"
            />
            <path
              d="M80 44v12 M440 44v12 M59 65h12 M59 315h12"
              stroke="#6ee7b7"
            />
            <rect
              x="100"
              y="85"
              width="170"
              height="120"
              fill="#6ee7b7"
              fillOpacity=".07"
              stroke="#6ee7b7"
              strokeDasharray="4 6"
            />
            <text x="122" y="127" fill="#f8fafc" fontSize="16">
              SALA
            </text>
            <text x="122" y="154" fill="#6ee7b7" fontSize="22">
              20,00 m²
            </text>
            <text x="314" y="120" fill="#b8c5d4" fontSize="12">
              COZINHA
            </text>
            <text x="120" y="276" fill="#b8c5d4" fontSize="12">
              DORMITÓRIO
            </text>
            <text x="330" y="267" fill="#b8c5d4" fontSize="12">
              APOIO
            </text>
          </svg>
          <div className={styles.scan} data-story-scan />
          <p>INFORMAÇÃO ESCRITA NA PRANCHA</p>
        </div>
        <div className={styles.review} data-story-review>
          <span className={styles.tag}>DADOS PARA REVISÃO</span>
          <h3>A leitura vira informação.</h3>
          <dl>
            <div>
              <dt>Ambiente</dt>
              <dd>Sala</dd>
            </div>
            <div>
              <dt>Área informada</dt>
              <dd>20,00 m²</dd>
            </div>
            <div>
              <dt>Perda escolhida</dt>
              <dd>10%</dd>
            </div>
          </dl>
          <p>
            <Icon name="manage_search" size={18} /> Conferência profissional
            antes de seguir
          </p>
        </div>
        <div className={styles.result} data-story-result>
          <span className={styles.tag}>CÁLCULO DETERMINÍSTICO</span>
          <p className={styles.quantity}>
            22,00 <span>m²</span>
          </p>
          <p>Revestimento com a perda definida</p>
          <div className={styles.bar}>
            <span data-story-bar />
          </div>
          <div className={styles.formula}>
            <span>20,00 m²</span>
            <span>× 1,10</span>
            <strong>= 22,00 m²</strong>
          </div>
          <p className={styles.trace}>
            <Icon name="rule" size={18} /> Dado + premissa + fórmula
          </p>
        </div>
      </div>
      <div className={styles.stageFooter}>
        <span>EXEMPLO ILUSTRATIVO · DADOS FICTÍCIOS</span>
        <span>LEITURA → CRITÉRIO → CÁLCULO</span>
      </div>
      <div className={styles.progress}>
        <span data-story-progress />
      </div>
    </div>
  );
}

export function ScrollStory() {
  return (
    <section
      id="como-funciona"
      className={styles.story}
      aria-labelledby="workflow-title"
      data-story
    >
      <div className={styles.intro}>
        <p className={styles.eyebrow}>01 / DO DOCUMENTO À CONFERÊNCIA</p>
        <h2 id="workflow-title">
          Menos transcrição.
          <br />
          <span>Mais espaço para o seu critério.</span>
        </h2>
        <div className={styles.introBottom}>
          <p>
            Acompanhe o caminho de uma informação até um quantitativo que pode
            ser conferido.
          </p>
          <a href="#produto">
            Ir direto ao produto <Icon name="south_east" size={18} />
          </a>
        </div>
      </div>
      <div className={styles.journey}>
        <StoryDrawing />
        <ol className={styles.chapters} data-story-chapters>
          {chapters.map((chapter) => (
            <li
              key={chapter.id}
              id={`etapa-${chapter.id}`}
              className={styles.chapter}
            >
              <p className={styles.chapterLabel}>
                <span>{chapter.number}</span> / {chapter.label}
                <Icon name={chapter.icon} size={22} />
              </p>
              <h3>{chapter.title}</h3>
              <p className={styles.description}>{chapter.text}</p>
              <p className={styles.note}>{chapter.note}</p>
            </li>
          ))}
        </ol>
      </div>
      <p className={styles.outro}>
        Da informação ao resultado.
        <br />
        <span>Com você em cada decisão.</span>
      </p>
    </section>
  );
}
