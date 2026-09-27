import Image from "next/image";
import { Icon } from "@/components/ui/icon";
import styles from "@/components/landing/landing.module.css";

const captures = {
  materials: {
    src: "/capturas/beta-materiais-memoria-desktop.webp",
    alt: "Quantitativo de materiais da residência sintética, com a memória de cálculo de porcelanato aberta.",
    width: 1440,
    height: 1000,
    title: "Materiais e memória de cálculo",
  },
  entry: {
    src: "/capturas/beta-entrada-desktop.webp",
    alt: "Espaço de trabalho QuantIA para iniciar levantamento, escolher escopo e abrir um projeto de demonstração.",
    width: 1440,
    height: 1000,
    title: "Escolha de escopo e documentos",
  },
  review: {
    src: "/capturas/beta-revisao-mobile.webp",
    alt: "Revisão mobile do levantamento sintético, identificada como demonstração com dados fictícios.",
    width: 390,
    height: 844,
    title: "Revisão do levantamento no celular",
  },
} as const;

export function ProductFigure({
  capture,
  hero = false,
}: {
  capture: keyof typeof captures;
  hero?: boolean;
}) {
  const { src, alt, width, height, title } = captures[capture];

  return (
    <figure className={styles.figure}>
      <div className={styles.figureBar}>
        <span>{title}</span>
        <span className={styles.figureTag}>DEMO</span>
      </div>
      <a
        href={src}
        target="_blank"
        rel="noreferrer"
        className={styles.captureLink}
        aria-label={`Ampliar: ${title} (abre em nova aba)`}
      >
        <Image
          src={src}
          alt={alt}
          width={width}
          height={height}
          sizes={
            capture === "review"
              ? "(max-width: 400px) 80vw, 312px"
              : "(max-width: 800px) 94vw, (max-width: 1280px) 52vw, 640px"
          }
          preload={hero}
          className={styles.capture}
        />
        <span className={styles.enlarge}>
          <Icon name="open_in_full" size={16} /> Ampliar captura
        </span>
      </a>
      <figcaption className={styles.caption}>
        Demonstração com dados fictícios.
      </figcaption>
    </figure>
  );
}
