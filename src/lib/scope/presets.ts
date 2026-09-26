import type {
  ScopeItemDefinition,
  ScopeItemId,
  ScopePreset,
} from "@/types/scope";

export const SCOPE_ITEMS: readonly ScopeItemDefinition[] = [
  {
    id: "piso",
    name: "Piso Cerâmico / Porcelanato",
    category: "pisos",
    categoryLabel: "Pisos & Pavimentação",
    unit: "m²",
    description:
      "Área de piso por ambiente com perda diferenciada por acabamento.",
  },
  {
    id: "argamassa",
    name: "Argamassa Colante ACIII",
    category: "pisos",
    categoryLabel: "Pisos & Pavimentação",
    unit: "kg",
    description: "Consumo de 5 kg/m² segundo SINAPI / TCPO PINI.",
  },
  {
    id: "rejunte",
    name: "Rejunte Cimentício",
    category: "pisos",
    categoryLabel: "Pisos & Pavimentação",
    unit: "kg",
    description: "Consumo de 0,5 kg/m² segundo SINAPI / TCPO PINI.",
  },
  {
    id: "impermeabilizacao",
    name: "Impermeabilização com Argamassa Polimérica",
    category: "pisos",
    categoryLabel: "Pisos & Pavimentação",
    unit: "m²",
    description:
      "Impermeabilização de pisos, rodapés (h=20cm) e paredes do box (h=2,10m) em áreas molhadas.",
    badge: "Derivado",
  },
  {
    id: "rodape",
    name: "Rodapé Linear",
    category: "rodapes",
    categoryLabel: "Rodapés & Acabamentos",
    unit: "m",
    description:
      "Perímetro dos ambientes com dedução matemática de vãos de portas.",
    badge: "Derivado",
  },
  {
    id: "emboco_reboco",
    name: "Emboço e Reboco Interno",
    category: "paredes",
    categoryLabel: "Paredes & Revestimentos",
    unit: "m²",
    description:
      "Área de paredes (perímetro × pé-direito) deduzindo portas e janelas.",
    badge: "Derivado",
  },
  {
    id: "pintura",
    name: "Selador e Pintura Acrílica (2 demãos)",
    category: "paredes",
    categoryLabel: "Paredes & Revestimentos",
    unit: "m²",
    description:
      "Pintura em paredes internas com fundo preparador e duas demãos.",
    badge: "Derivado",
  },
  {
    id: "revestimento_parede",
    name: "Revestimento Cerâmico de Parede",
    category: "paredes",
    categoryLabel: "Paredes & Revestimentos",
    unit: "m²",
    description:
      "Requer área líquida de aplicação e acabamento cerâmico confirmados nas premissas.",
    badge: "Derivado",
  },
  {
    id: "fachada",
    name: "Fachada & Áreas Externas",
    category: "paredes",
    categoryLabel: "Paredes & Revestimentos",
    unit: "m²",
    description: "Requer área líquida medida da fachada externa nas premissas.",
    badge: "Derivado",
  },
  {
    id: "alvenaria",
    name: "Alvenaria & Blocos de Vedação",
    category: "paredes",
    categoryLabel: "Paredes & Revestimentos",
    unit: "m²",
    description:
      "Requer área líquida medida de paredes únicas, sem duplicação entre cômodos.",
    badge: "Derivado",
  },
  {
    id: "estrutura",
    name: "Estrutura (Concreto, Aço e Formas)",
    category: "estrutura",
    categoryLabel: "Estrutural",
    unit: "m³",
    description:
      "Concreto usinado Fck 30 MPa, armadura CA-50 e formas de madeira compensada.",
    badge: "Multi-Doc",
  },
  {
    id: "eletrica",
    name: "Instalações Elétricas (Pontos e Cabos)",
    category: "eletrica",
    categoryLabel: "Elétrica",
    unit: "un",
    description:
      "Pontos de tomada/luz, eletrodutos flexíveis e condutores de cobre.",
    badge: "Multi-Doc",
  },
  {
    id: "hidrossanitario",
    name: "Instalações Hidrossanitárias",
    category: "hidrossanitario",
    categoryLabel: "Hidrossanitário",
    unit: "m",
    description: "Tubulações prediais de água fria e esgoto sanitário em PVC.",
    badge: "Multi-Doc",
  },
];

export const TEMPLATE_PRESETS: readonly ScopePreset[] = [
  {
    id: "padrao-completo",
    name: "Padrão Completo",
    description:
      "Quantifica pisos, argamassa, rejunte, rodapés e acabamentos de paredes.",
    itemIds: [
      "piso",
      "argamassa",
      "rejunte",
      "impermeabilizacao",
      "rodape",
      "emboco_reboco",
      "pintura",
      "revestimento_parede",
      "alvenaria",
    ],
    isBuiltIn: true,
  },
  {
    id: "todas-disciplinas",
    name: "Todas as Disciplinas (Global)",
    description:
      "Arquitetura completa + Estrutural + Elétrica + Hidrossanitária.",
    itemIds: [
      "piso",
      "argamassa",
      "rejunte",
      "impermeabilizacao",
      "rodape",
      "emboco_reboco",
      "pintura",
      "revestimento_parede",
      "fachada",
      "alvenaria",
      "estrutura",
      "eletrica",
      "hidrossanitario",
    ],
    isBuiltIn: true,
  },
  {
    id: "pisos-rodapes",
    name: "Pisos & Rodapés",
    description: "Foco exclusivo no pacote de assentamento de pisos e rodapés.",
    itemIds: ["piso", "argamassa", "rejunte", "rodape"],
    isBuiltIn: true,
  },
  {
    id: "paredes-pintura",
    name: "Paredes & Pintura",
    description: "Reboco interno e pintura acrílica em duas demãos.",
    itemIds: ["emboco_reboco", "pintura"],
    isBuiltIn: true,
  },
  {
    id: "revestimentos-basicos",
    name: "Apenas Revestimento Cerâmico",
    description: "Piso cerâmico, argamassa colante e rejunte cimentício.",
    itemIds: ["piso", "argamassa", "rejunte"],
    isBuiltIn: true,
  },
];

export const DEFAULT_PRESET: ScopePreset = TEMPLATE_PRESETS[0];

export const ALL_SCOPE_ITEM_IDS: readonly ScopeItemId[] = SCOPE_ITEMS.map(
  (item) => item.id,
);

/**
 * Agrupa os itens de escopo por categoria para renderização na interface.
 */
export function agruparItensPorCategoria(): Map<string, ScopeItemDefinition[]> {
  const grupos = new Map<string, ScopeItemDefinition[]>();
  for (const item of SCOPE_ITEMS) {
    const list = grupos.get(item.categoryLabel) ?? [];
    list.push(item);
    grupos.set(item.categoryLabel, list);
  }
  return grupos;
}

/**
 * Encontra preset com a mesma lista de itens selecionados, se existir.
 */
export function encontrarPresetCorrespondente(
  itemIds: readonly ScopeItemId[],
  presets: readonly ScopePreset[],
): ScopePreset | null {
  const sortedTarget = [...itemIds].sort().join(",");
  for (const preset of presets) {
    const sortedPreset = [...preset.itemIds].sort().join(",");
    if (sortedTarget === sortedPreset) {
      return preset;
    }
  }
  return null;
}
