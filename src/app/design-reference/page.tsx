import type { Metadata } from "next";

import { DesignReference } from "@/components/brand/design-reference";

export const metadata: Metadata = {
  title: "Referências de interface | QuantIA",
  robots: { index: false, follow: false },
};

export default function DesignReferencePage() {
  return (
    <main data-design-reference>
      <DesignReference />
    </main>
  );
}
