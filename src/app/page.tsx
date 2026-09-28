import type { Metadata } from "next";
import { LandingPage } from "@/components/landing/landing-page";

const socialTitle =
  "QuantIA | Da prancha ao quantitativo que você consegue conferir";
const description =
  "Levantamento de materiais a partir de PDFs, com revisão de dados, premissas e memória de cálculo. Conheça o QuantIA e os limites da beta por convite.";

export const metadata: Metadata = {
  title: "QuantIA",
  description,
  openGraph: {
    title: socialTitle,
    description,
    type: "website",
    locale: "pt_BR",
    siteName: "QuantIA",
  },
  twitter: { card: "summary", title: socialTitle, description },
};

export default function Home() {
  return <LandingPage />;
}
