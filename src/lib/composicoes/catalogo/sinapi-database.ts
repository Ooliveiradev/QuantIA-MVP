import type { Composicao } from "@/types/composicao";

/**
 * Catálogo Oficial do SINAPI (Caixa Econômica Federal / IBGE) versionado.
 * Implementa a base canônica de composições analíticas da construção civil (Issue #85)
 * em alinhamento estrito com o mapa de insumos de docs/COBERTURA-MATERIAIS.md.
 */

export const BANCO_COMPOSICOES_SINAPI: readonly Composicao[] = [
  // ==========================================
  // ACABAMENTOS: Pisos, Rodapés, Argamassa e Rejunte
  // ==========================================
  {
    codigo: "87251",
    fonte: "sinapi",
    versao: "2026-09",
    dataVigencia: "2026-09-01",
    descricao: "Revestimento cerâmico para piso com placas tipo porcelanato em ambientes internos",
    unidade: "m²",
    estado: "GERAL",
    insumos: [
      {
        codigo: "00001280",
        descricao: "Porcelanato esmaltado",
        unidade: "m²",
        coeficiente: 1.0,
        perdaPadrao: 0.08,
      },
      {
        codigo: "00037591",
        descricao: "Argamassa colante AC-III para porcelanato",
        unidade: "kg",
        coeficiente: 5.0,
        perdaPadrao: 0.0,
      },
      {
        codigo: "00034357",
        descricao: "Rejunte cimentício colorido",
        unidade: "kg",
        coeficiente: 0.5,
        perdaPadrao: 0.0,
      },
    ],
  },
  {
    codigo: "87251",
    fonte: "sinapi",
    versao: "2026-08",
    dataVigencia: "2026-08-01",
    descricao: "Revestimento cerâmico para piso com placas tipo porcelanato em ambientes internos (Versão Anterior)",
    unidade: "m²",
    estado: "GERAL",
    insumos: [
      {
        codigo: "00001280",
        descricao: "Porcelanato esmaltado",
        unidade: "m²",
        coeficiente: 1.0,
        perdaPadrao: 0.08,
      },
      {
        codigo: "00037591",
        descricao: "Argamassa colante AC-III para porcelanato",
        unidade: "kg",
        coeficiente: 5.0,
        perdaPadrao: 0.0,
      },
      {
        codigo: "00034357",
        descricao: "Rejunte cimentício colorido",
        unidade: "kg",
        coeficiente: 0.5,
        perdaPadrao: 0.0,
      },
    ],
  },
  {
    codigo: "92396",
    fonte: "sinapi",
    versao: "2026-09",
    dataVigencia: "2026-09-01",
    descricao: "Piso laminado de alta resistência com manta termoacústica",
    unidade: "m²",
    estado: "GERAL",
    insumos: [
      {
        codigo: "00036184",
        descricao: "Piso laminado clicado",
        unidade: "m²",
        coeficiente: 1.0,
        perdaPadrao: 0.08,
      },
      {
        codigo: "00036185",
        descricao: "Manta de polietileno expandido 2mm",
        unidade: "m²",
        coeficiente: 1.05,
        perdaPadrao: 0.05,
      },
    ],
  },
  {
    codigo: "88648",
    fonte: "sinapi",
    versao: "2026-09",
    dataVigencia: "2026-09-01",
    descricao: "Rodapé linear cerâmico/porcelanato h=7cm assentado com argamassa",
    unidade: "m",
    estado: "GERAL",
    insumos: [
      {
        codigo: "00001300",
        descricao: "Rodapé cerâmico comercial h=7cm",
        unidade: "m",
        coeficiente: 1.0,
        perdaPadrao: 0.05,
      },
      {
        codigo: "00037591",
        descricao: "Argamassa colante para assentamento de rodapé",
        unidade: "kg",
        coeficiente: 0.6,
        perdaPadrao: 0.0,
      },
    ],
  },
  // ==========================================
  // PAREDES & PINTURA: Emboço, Reboco e Tintas
  // ==========================================
  {
    codigo: "87530",
    fonte: "sinapi",
    versao: "2026-09",
    dataVigencia: "2026-09-01",
    descricao: "Emboço ou massa única para paredes internas, espessura 20mm com argamassa traço 1:2:8",
    unidade: "m²",
    estado: "GERAL",
    insumos: [
      {
        codigo: "00087530-1",
        descricao: "Argamassa emboço massa única traço 1:2:8",
        unidade: "m²",
        coeficiente: 1.0,
        perdaPadrao: 0.08,
      },
    ],
  },
  {
    codigo: "88489",
    fonte: "sinapi",
    versao: "2026-09",
    dataVigencia: "2026-09-01",
    descricao: "Aplicação de pintura acrílica fosca em paredes internas, duas demãos",
    unidade: "m²",
    estado: "GERAL",
    insumos: [
      {
        codigo: "00007356",
        descricao: "Tinta acrílica fosca premium",
        unidade: "m²",
        coeficiente: 1.0,
        perdaPadrao: 0.05,
      },
    ],
  },
  {
    codigo: "87878",
    fonte: "sinapi",
    versao: "2026-09",
    dataVigencia: "2026-09-01",
    descricao: "Chapisco convencional aplicado em alvenaria interna espessura 5mm",
    unidade: "m²",
    estado: "GERAL",
    insumos: [
      {
        codigo: "00037042",
        descricao: "Argamassa para chapisco traço 1:3",
        unidade: "m²",
        coeficiente: 1.0,
        perdaPadrao: 0.05,
      },
    ],
  },
  {
    codigo: "89170",
    fonte: "sinapi",
    versao: "2026-09",
    dataVigencia: "2026-09-01",
    descricao: "Alvenaria de vedação de blocos cerâmicos furados 14x19x39cm",
    unidade: "m²",
    estado: "GERAL",
    insumos: [
      {
        codigo: "00000682",
        descricao: "Bloco cerâmico 14x19x39cm",
        unidade: "un",
        coeficiente: 13.5,
        perdaPadrao: 0.05,
      },
    ],
  },
  // ==========================================
  // ESQUADRIAS: Portas e Janelas
  // ==========================================
  {
    codigo: "90842",
    fonte: "sinapi",
    versao: "2026-09",
    dataVigencia: "2026-09-01",
    descricao: "Kit porta de madeira para pintura 80x210cm com batentes e fechadura",
    unidade: "un",
    estado: "GERAL",
    insumos: [
      {
        codigo: "00010553",
        descricao: "Porta de madeira lisa 80x210cm completa montada",
        unidade: "un",
        coeficiente: 1.0,
        perdaPadrao: 0.0,
      },
    ],
  },
  {
    codigo: "94559",
    fonte: "sinapi",
    versao: "2026-09",
    dataVigencia: "2026-09-01",
    descricao: "Janela de correr em alumínio anodizado 2 folhas com vidro",
    unidade: "m²",
    estado: "GERAL",
    insumos: [
      {
        codigo: "00039026",
        descricao: "Janela de correr em alumínio com vidro",
        unidade: "m²",
        coeficiente: 1.0,
        perdaPadrao: 0.0,
      },
    ],
  },
  // ==========================================
  // ESTRUTURA (Issue #87 / docs/COBERTURA-MATERIAIS.md)
  // ==========================================
  {
    codigo: "94970",
    fonte: "sinapi",
    versao: "2026-09",
    dataVigencia: "2026-09-01",
    descricao: "Concreto usinado bombeável Fck 30 MPa para lajes, vigas e pilares",
    unidade: "m³",
    estado: "GERAL",
    insumos: [
      {
        codigo: "00011145",
        descricao: "Concreto usinado bombeável classe C30",
        unidade: "m³",
        coeficiente: 1.0,
        perdaPadrao: 0.03,
      },
    ],
  },
  {
    codigo: "92762",
    fonte: "sinapi",
    versao: "2026-09",
    dataVigencia: "2026-09-01",
    descricao: "Armação de aço CA-50 em estrutura de concreto armado (corte e dobra)",
    unidade: "kg",
    estado: "GERAL",
    insumos: [
      {
        codigo: "00000033",
        descricao: "Aço CA-50 em barras",
        unidade: "kg",
        coeficiente: 1.0,
        perdaPadrao: 0.07,
      },
      {
        codigo: "00000370",
        descricao: "Arame recozido 18 BWG",
        unidade: "kg",
        coeficiente: 0.02,
        perdaPadrao: 0.0,
      },
    ],
  },
  {
    codigo: "92412",
    fonte: "sinapi",
    versao: "2026-09",
    dataVigencia: "2026-09-01",
    descricao: "Fabricação e desmoldagem de formas em compensado resinado 12mm",
    unidade: "m²",
    estado: "GERAL",
    insumos: [
      {
        codigo: "00001358",
        descricao: "Chapa compensado resinado 12mm",
        unidade: "m²",
        coeficiente: 1.0,
        perdaPadrao: 0.05,
      },
    ],
  },
  // ==========================================
  // ELÉTRICA (Issue #87 / docs/COBERTURA-MATERIAIS.md)
  // ==========================================
  {
    codigo: "91946",
    fonte: "sinapi",
    versao: "2026-09",
    dataVigencia: "2026-09-01",
    descricao: "Ponto de tomada de embutir 2P+T 10A com caixa 4x2 e placa",
    unidade: "un",
    estado: "GERAL",
    insumos: [
      {
        codigo: "00038101",
        descricao: "Tomada 2P+T 10A completa",
        unidade: "un",
        coeficiente: 1.0,
        perdaPadrao: 0.0,
      },
    ],
  },
  {
    codigo: "91834",
    fonte: "sinapi",
    versao: "2026-09",
    dataVigencia: "2026-09-01",
    descricao: "Eletroduto flexível corrugado reforçado PVC DN 25mm (3/4\")",
    unidade: "m",
    estado: "GERAL",
    insumos: [
      {
        codigo: "00002688",
        descricao: "Eletroduto flexível PVC corrugado DN 25mm",
        unidade: "m",
        coeficiente: 1.0,
        perdaPadrao: 0.05,
      },
    ],
  },
  {
    codigo: "91926",
    fonte: "sinapi",
    versao: "2026-09",
    dataVigencia: "2026-09-01",
    descricao: "Cabo de cobre flexível isolado 2,5 mm² 750V para circuitos terminais",
    unidade: "m",
    estado: "GERAL",
    insumos: [
      {
        codigo: "00001014",
        descricao: "Cabo de cobre flexível 2,5mm²",
        unidade: "m",
        coeficiente: 1.0,
        perdaPadrao: 0.05,
      },
    ],
  },
  // ==========================================
  // HIDROSSANITÁRIO (Issue #87 / docs/COBERTURA-MATERIAIS.md)
  // ==========================================
  {
    codigo: "89714",
    fonte: "sinapi",
    versao: "2026-09",
    dataVigencia: "2026-09-01",
    descricao: "Tubo PVC série normal para esgoto predial DN 100mm",
    unidade: "m",
    estado: "GERAL",
    insumos: [
      {
        codigo: "00009838",
        descricao: "Tubo PVC esgoto ponta e bolsa DN 100mm",
        unidade: "m",
        coeficiente: 1.0,
        perdaPadrao: 0.05,
      },
    ],
  },
  {
    codigo: "89356",
    fonte: "sinapi",
    versao: "2026-09",
    dataVigencia: "2026-09-01",
    descricao: "Tubo PVC soldável para água fria predial DN 25mm (3/4\")",
    unidade: "m",
    estado: "GERAL",
    insumos: [
      {
        codigo: "00009869",
        descricao: "Tubo PVC soldável água fria DN 25mm",
        unidade: "m",
        coeficiente: 1.0,
        perdaPadrao: 0.05,
      },
    ],
  },
];
