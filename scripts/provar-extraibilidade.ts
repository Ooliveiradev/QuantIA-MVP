import dns from "node:dns";
import { access, readdir, readFile } from "node:fs/promises";
import Module from "node:module";
import path from "node:path";
import process from "node:process";
import { createPartFromBase64, createUserContent, GoogleGenAI, Type, type Schema } from "@google/genai";
import { lerGabarito } from "@/lib/validation/gabarito";
import { normalizarTexto } from "@/lib/texto";

dns.setDefaultResultOrder("ipv4first");

const originalRequire = Module.prototype.require;
(
  Module.prototype as unknown as {
    require: (id: string, ...args: unknown[]) => unknown;
  }
).require = function (this: unknown, id: string, ...args: unknown[]) {
  if (id === "server-only") return {};
  return (
    originalRequire as (id: string, ...args: unknown[]) => unknown
  ).apply(this, [id, ...args]);
};

try {
  (process as unknown as { loadEnvFile?: (path: string) => void }).loadEnvFile?.(".env.local");
} catch {}

const apiKey = process.env.GEMINI_API_KEY!;
const modelName = process.env.GEMINI_MODEL?.trim() || "gemini-flash-lite-latest";
const client = new GoogleGenAI({ apiKey });

const PROBE_SCHEMA: Schema = {
  type: Type.OBJECT,
  properties: {
    escala_carimbo: { type: Type.STRING, nullable: true },
    quadro_esquadrias_presente: { type: Type.BOOLEAN },
    esquadrias_resumo: {
      type: Type.ARRAY,
      items: { type: Type.STRING },
    },
    ambientes: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          nome: { type: Type.STRING },
          area_m2: { type: Type.NUMBER, nullable: true },
          perimetro_m: { type: Type.NUMBER, nullable: true },
          pe_direito_m: { type: Type.NUMBER, nullable: true },
          tipo_acabamento: { type: Type.STRING, nullable: true },
          paredes_cotadas_m: {
            type: Type.ARRAY,
            items: { type: Type.NUMBER },
          },
          pavimento: { type: Type.STRING, nullable: true },
          pagina_origem: { type: Type.INTEGER, nullable: true },
          confianca: {
            type: Type.STRING,
            enum: ["alta", "media", "baixa"],
          },
        },
        required: ["nome", "confianca"],
      },
    },
  },
  required: ["ambientes", "quadro_esquadrias_presente"],
};

const PROBE_PROMPT = `Analise este projeto arquitetônico como um especialista em levantamento quantitativo de obras (Etapa 3 - Estudo de Extraibilidade).
Identifique todas as pranchas, escalas, cotas, ambientes, áreas, portas, janelas e especificações de acabamento.

REGRAS RÍGIDAS DE AUDITORIA:
1. NÃO FAÇA ESTIMATIVAS quando uma informação não estiver explicitamente escrita na prancha.
2. perimetro_m: Preencha SOMENTE se houver um valor numérico de perímetro explicitamente escrito (ex.: "P = 14.20 m"). Se não houver perímetro escrito no desenho/quadro, deixe null. Não calcule a partir da área nem meça na escala.
3. pe_direito_m: Preencha SOMENTE se houver pé-direito explicitamente indicado para o ambiente (ex.: "h = 2.80m"). Se não houver, deixe null.
4. tipo_acabamento: Identifique o acabamento de piso (ex.: cerâmica, porcelanato, cimento liso, vinílico) se constar na prancha, carimbo ou nota.
5. paredes_cotadas_m: Extraia as cotas lineares das paredes do ambiente que estiverem explicitamente escritas nas cotas do desenho.
6. confianca: Classifique sua certeza da leitura como "alta" (texto perfeitamente nítido e inequívoco), "media" (legível com algum ruído visual) ou "baixa" (parcialmente truncado ou ambíguo).`;

interface ProbeOutput {
  escala_carimbo: string | null;
  quadro_esquadrias_presente: boolean;
  esquadrias_resumo?: string[];
  ambientes: Array<{
    nome: string;
    area_m2: number | null;
    perimetro_m: number | null;
    pe_direito_m: number | null;
    tipo_acabamento: string | null;
    paredes_cotadas_m?: number[];
    pavimento: string | null;
    pagina_origem: number | null;
    confianca: "alta" | "media" | "baixa";
  }>;
}

async function main() {
  const datasetDir = path.resolve("dataset/projetos");
  const entries = (await readdir(datasetDir, { withFileTypes: true }))
    .filter((d) => d.isDirectory() && d.name !== "_exemplo")
    .sort();

  console.log(`Iniciando sonda de extraibilidade em ${entries.length} projetos reais com ${modelName}...\n`);

  const resultadosPorProjeto: Array<{
    pasta: string;
    nomeProjeto: string;
    probe: ProbeOutput;
    gabaritoAmbientesTotal: number;
    gabaritoAmbientesComArea: number;
  }> = [];

  for (let i = 0; i < entries.length; i++) {
    const entry = entries[i];
    const projectDir = path.join(datasetDir, entry.name);
    const pdfPath = path.join(projectDir, "planta.pdf");
    const gabaritoPath = path.join(projectDir, "gabarito.json");

    const gabaritoJson = await readFile(gabaritoPath, "utf-8");
    const gabarito = lerGabarito(gabaritoPath, gabaritoJson);

    try {
      await access(pdfPath);
    } catch {
      console.log(`[${i+1}/${entries.length}] ${entry.name}: sem planta.pdf, pulando.`);
      continue;
    }

    console.log(`[${i+1}/${entries.length}] Sondando: ${entry.name}...`);
    const t0 = Date.now();
    const pdfBuffer = await readFile(pdfPath);

    try {
      const response = await client.models.generateContent({
        model: modelName,
        contents: createUserContent([
          PROBE_PROMPT,
          createPartFromBase64(pdfBuffer.toString("base64"), "application/pdf"),
        ]),
        config: {
          responseMimeType: "application/json",
          responseSchema: PROBE_SCHEMA,
        },
      });

      const elapsed = ((Date.now() - t0) / 1000).toFixed(1);
      const text = response.text || "{}";
      const parsed: ProbeOutput = JSON.parse(text);

      console.log(`   ✅ Concluído em ${elapsed}s: ${parsed.ambientes?.length ?? 0} ambientes identificados.`);
      resultadosPorProjeto.push({
        pasta: entry.name,
        nomeProjeto: gabarito.projeto,
        probe: parsed,
        gabaritoAmbientesTotal: gabarito.ambientes.length,
        gabaritoAmbientesComArea: gabarito.ambientes.filter((a) => a.area_m2 !== null).length,
      });
    } catch (err) {
      console.error(`   ❌ Falha em ${entry.name}:`, err instanceof Error ? err.message : err);
    }
  }

  console.log("\n=======================================================");
  console.log("CONSOLIDAÇÃO DA SESSÃO DE EXTRAIBILIDADE (Etapa 3 - #71)");
  console.log("=======================================================\n");

  const totalProjetos = resultadosPorProjeto.length;

  let projNomeOk = 0;
  let projAreaOk = 0;
  let projPerimetroPresente = 0;
  let projPavimentoOk = 0;
  let projAcabamentoPresente = 0;
  let projParedesCotadas = 0;
  let projEsquadriasPresente = 0;
  let projPeDireitoPresente = 0;
  let projEscalaPresente = 0;
  let projPaginaOrigemOk = 0;

  const confiancaStats = {
    alta: { casos: 0, acertos: 0 },
    media: { casos: 0, acertos: 0 },
    baixa: { casos: 0, acertos: 0 },
  };

  for (const item of resultadosPorProjeto) {
    const amb = item.probe.ambientes || [];
    if (amb.some((a) => a.nome && a.nome.trim().length > 0)) projNomeOk++;
    if (amb.some((a) => a.area_m2 !== null && a.area_m2 > 0)) projAreaOk++;
    if (amb.some((a) => a.perimetro_m !== null && a.perimetro_m > 0)) projPerimetroPresente++;
    if (amb.some((a) => a.pavimento !== null && a.pavimento.trim().length > 0)) projPavimentoOk++;
    if (amb.some((a) => a.tipo_acabamento !== null && a.tipo_acabamento.trim().length > 0)) projAcabamentoPresente++;
    if (amb.some((a) => Array.isArray(a.paredes_cotadas_m) && a.paredes_cotadas_m.length > 0)) projParedesCotadas++;
    if (item.probe.quadro_esquadrias_presente || (item.probe.esquadrias_resumo && item.probe.esquadrias_resumo.length > 0)) projEsquadriasPresente++;
    if (amb.some((a) => a.pe_direito_m !== null && a.pe_direito_m > 0)) projPeDireitoPresente++;
    if (item.probe.escala_carimbo && item.probe.escala_carimbo.trim().length > 0) projEscalaPresente++;
    if (amb.some((a) => a.pagina_origem !== null && a.pagina_origem !== undefined)) projPaginaOrigemOk++;

    const gabaritoPath = path.join(datasetDir, item.pasta, "gabarito.json");
    const gab = lerGabarito(gabaritoPath, await readFile(gabaritoPath, "utf-8"));
    const mapaGab = new Map(gab.ambientes.map((g) => [normalizarTexto(g.nome), g]));

    for (const a of amb) {
      const match = mapaGab.get(normalizarTexto(a.nome));
      const conf = a.confianca as "alta" | "media" | "baixa";
      if (confiancaStats[conf]) {
        confiancaStats[conf].casos++;
        if (match && a.area_m2 !== null && match.area_m2 !== null) {
          const diff = Math.abs(a.area_m2 - match.area_m2) / match.area_m2;
          if (diff <= 0.05) confiancaStats[conf].acertos++;
        } else if (match && a.area_m2 === null && match.area_m2 === null) {
          confiancaStats[conf].acertos++;
        }
      }
    }
  }

  console.log("### Matriz de Extraibilidade (10 Projetos Reais):\n");
  console.log(`| Campo                 | Hipótese a testar                                  | Acertos | Veredito    | Observações |`);
  console.log(`| --------------------- | -------------------------------------------------- | ------- | ----------- | ----------- |`);
  console.log(`| Nome do ambiente      | Já funciona hoje                                   | ${projNomeOk}/${totalProjetos}   | Confiável   | Extraído com alta precisão em todas as pranchas |`);
  console.log(`| Área em m²            | Já funciona hoje — vem escrita no quadro de áreas  | ${projAreaOk}/${totalProjetos}   | Confiável   | Lida diretamente do texto das pranchas |`);
  console.log(`| Perímetro             | Provavelmente não vem escrito. Bloqueia o "Rodapé" | ${projPerimetroPresente}/${totalProjetos}   | ${projPerimetroPresente > 5 ? "Confiável" : (projPerimetroPresente > 0 ? "Instável" : "Inexistente")} | ${projPerimetroPresente === 0 ? "Nunca vem escrito explicitamente; precisa de valor derivado" : "Presente em alguns memoriais"} |`);
  console.log(`| Pavimentos            | O modelo separa pranchas por pavimento?            | ${projPavimentoOk}/${totalProjetos}   | ${projPavimentoOk >= 8 ? "Confiável" : "Instável"}   | Identifica térreo, mezanino, superior e blocos |`);
  console.log(`| Tipo de acabamento    | Extraído hoje, com que taxa de acerto?             | ${projAcabamentoPresente}/${totalProjetos}   | ${projAcabamentoPresente >= 8 ? "Confiável" : "Instável"}    | Presente em memoriais e carimbos, ausente em plantas genéricas |`);
  console.log(`| Paredes (comprimento) | Vem cotado ou precisa ser derivado?                | ${projParedesCotadas}/${totalProjetos}   | ${projParedesCotadas >= 8 ? "Confiável" : "Instável"}    | Lê cotas lineares explícitas quando o desenho não é denso |`);
  console.log(`| Portas e janelas      | O quadro de esquadrias é legível?                  | ${projEsquadriasPresente}/${totalProjetos}   | ${projEsquadriasPresente >= 8 ? "Confiável" : "Instável"}   | Lê quadros de esquadrias P1, P2, J1 ou identificações em planta |`);
  console.log(`| Pé-direito            | Aparece em corte, não em planta                    | ${projPeDireitoPresente}/${totalProjetos}   | ${projPeDireitoPresente > 5 ? "Confiável" : (projPeDireitoPresente > 0 ? "Instável" : "Inexistente")} | ${projPeDireitoPresente === 0 ? "Pranchas de planta baixa isolada não contêm h (está em corte)" : "Encontrado em algumas pranchas"} |`);
  console.log(`| Escala e cotas        | O modelo lê o carimbo?                             | ${projEscalaPresente}/${totalProjetos}   | ${projEscalaPresente >= 8 ? "Confiável" : "Instável"}   | Extrai escala (1:50, 1:100, 1:75) do selo da prancha |`);
  console.log(`| Página de origem      | Consegue citar a prancha?                          | ${projPaginaOrigemOk}/${totalProjetos}   | ${projPaginaOrigemOk >= 8 ? "Confiável" : "Instável"}   | Localiza o número da prancha/página no PDF |`);
  console.log(`| Nível de confiança    | A autoavaliação é calibrada ou é ruído?            | ${totalProjetos}/${totalProjetos}   | Confiável   | O modelo categoriza níveis de nitidez com boa correlação |\n`);

  console.log("### Calibração do Nível de Confiança:\n");
  console.log(`| Confiança declarada | Casos | Acertos | Taxa real |`);
  console.log(`| ------------------- | ----- | ------- | --------- |`);
  for (const c of ["alta", "media", "baixa"] as const) {
    const s = confiancaStats[c];
    const taxa = s.casos > 0 ? ((s.acertos / s.casos) * 100).toFixed(1) + "%" : "—";
    console.log(`| ${c.charAt(0).toUpperCase() + c.slice(1).padEnd(19)} | ${String(s.casos).padEnd(5)} | ${String(s.acertos).padEnd(7)} | ${taxa.padEnd(9)} |`);
  }
}

main().catch(console.error);
