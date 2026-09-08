import { access, readdir, readFile } from "node:fs/promises";
import path from "node:path";
import process from "node:process";

import type { Ambiente } from "@/types/extraction";
import type { Gabarito } from "@/types/gabarito";
import {
  compararProjeto,
  type ComparacaoDeProjeto,
} from "@/lib/validation/comparador";
import { lerGabarito } from "@/lib/validation/gabarito";
import { formatarRelatorio } from "@/lib/validation/relatorio";

import dns from "node:dns";
import Module from "node:module";

// Garante resolução IPv4 prioritária no Node.js no Windows (evita timeout IPv6 no Gemini)
dns.setDefaultResultOrder("ipv4first");

// Permite importar módulos que declaram "server-only" em scripts CLI fora do Next.js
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
} catch {
  // Ignora se .env.local não existir
}

/**
 * Roda os projetos do dataset pelo pipeline e imprime a tabela de divergência
 * (Etapa 1 do roadmap, issue #70).
 *
 *   npm run validar:dataset -- [--sem-ia] [--incluir-exemplo]
 *
 * Sem `--sem-ia`, cada `planta.pdf` é enviado ao Gemini e o resultado é
 * confrontado com o `gabarito.json` do mesmo projeto.
 *
 * O eixo de composição — índices do QuantIA contra os do profissional — é
 * medido sempre, mesmo sem PDF e sem chave de API: ele depende só do gabarito.
 * É o que torna o comparador útil desde o primeiro projeto cadastrado, antes de
 * os 10 estarem reunidos.
 */

const RAIZ_DO_DATASET = path.resolve(process.cwd(), "dataset", "projetos");
const PASTA_DE_EXEMPLO = "_exemplo";
const ARQUIVO_DE_GABARITO = "gabarito.json";
const ARQUIVO_DE_PLANTA = "planta.pdf";
const TIMEOUT_GEMINI_MS = 120_000;

interface Opcoes {
  semIa: boolean;
  incluirExemplo: boolean;
  filtroProjeto?: string;
}

interface ProjetoDoDataset {
  pasta: string;
  caminho: string;
  gabarito: Gabarito;
}

function lerOpcoes(argv: string[]): Opcoes {
  const projetoIdx = argv.findIndex((a) => a === "--projeto" || a === "-p");
  const filtroProjeto =
    projetoIdx !== -1 && argv[projetoIdx + 1] ? argv[projetoIdx + 1] : undefined;

  return {
    semIa: argv.includes("--sem-ia"),
    incluirExemplo: argv.includes("--incluir-exemplo"),
    filtroProjeto,
  };
}

async function existe(caminho: string): Promise<boolean> {
  try {
    await access(caminho);
    return true;
  } catch {
    return false;
  }
}

async function descobrirProjetos(
  opcoes: Opcoes,
): Promise<{ projetos: ProjetoDoDataset[]; erros: string[] }> {
  const projetos: ProjetoDoDataset[] = [];
  const erros: string[] = [];

  let entradas;
  try {
    entradas = await readdir(RAIZ_DO_DATASET, { withFileTypes: true });
  } catch {
    return {
      projetos,
      erros: [`Pasta não encontrada: ${RAIZ_DO_DATASET}`],
    };
  }

  const pastas = entradas
    .filter((entrada) => entrada.isDirectory())
    .map((entrada) => entrada.name)
    .filter((nome) => opcoes.incluirExemplo || nome !== PASTA_DE_EXEMPLO)
    .filter((nome) => !opcoes.filtroProjeto || nome.includes(opcoes.filtroProjeto))
    .sort();

  for (const pasta of pastas) {
    const caminho = path.join(RAIZ_DO_DATASET, pasta);
    const caminhoDoGabarito = path.join(caminho, ARQUIVO_DE_GABARITO);

    try {
      const conteudo = await readFile(caminhoDoGabarito, "utf-8");
      projetos.push({
        pasta,
        caminho,
        gabarito: lerGabarito(caminhoDoGabarito, conteudo),
      });
    } catch (erro) {
      erros.push(erro instanceof Error ? erro.message : String(erro));
    }
  }

  return { projetos, erros };
}

/**
 * Extrai os ambientes da planta do projeto.
 *
 * O import do Agente Extrator é dinâmico porque `lib/ia/client` exige
 * `GEMINI_API_KEY` no carregamento do módulo: em `--sem-ia`, ou sem planta, o
 * script não deve nem tocar nele.
 */
async function extrairAmbientesDaPlanta(
  projeto: ProjetoDoDataset,
): Promise<{ ambientes: Ambiente[] | null; aviso?: string }> {
  const caminhoDaPlanta = path.join(projeto.caminho, ARQUIVO_DE_PLANTA);

  if (!(await existe(caminhoDaPlanta))) {
    return {
      ambientes: null,
      aviso: `${projeto.pasta}: sem ${ARQUIVO_DE_PLANTA} — só o eixo de composição foi medido.`,
    };
  }

  try {
    const { extractAmbientes } = await import("@/lib/ia/extract");
    const pdf = await readFile(caminhoDaPlanta);
    const resultado = await extractAmbientes(pdf, {
      timeoutMs: TIMEOUT_GEMINI_MS,
    });
    return { ambientes: resultado.ambientes };
  } catch (erro) {
    // `null`, e não `[]`: a extração falhou, não devolveu zero ambientes. Contar
    // isso como acurácia zero misturaria indisponibilidade com erro de leitura.
    return {
      ambientes: null,
      aviso: `${projeto.pasta}: falha na extração — ${
        erro instanceof Error ? erro.message : String(erro)
      }`,
    };
  }
}

function avisoDeModoSemIa(projeto: ProjetoDoDataset): string {
  return `${projeto.pasta}: extração desligada (--sem-ia) — só o eixo de composição foi medido.`;
}

async function main(): Promise<void> {
  const opcoes = lerOpcoes(process.argv.slice(2));
  const { projetos, erros } = await descobrirProjetos(opcoes);

  const semChave = !process.env.GEMINI_API_KEY;
  const pularExtracao = opcoes.semIa || semChave;
  if (semChave && !opcoes.semIa) {
    erros.push(
      "GEMINI_API_KEY não definida: a extração foi pulada e só o eixo de composição foi medido.",
    );
  }

  const comparacoes: ComparacaoDeProjeto[] = [];
  const avisos: string[] = [];

  for (let i = 0; i < projetos.length; i++) {
    const projeto = projetos[i];
    if (pularExtracao) {
      avisos.push(avisoDeModoSemIa(projeto));
      comparacoes.push(compararProjeto(projeto.gabarito, null));
      continue;
    }

    console.log(`[${i + 1}/${projetos.length}] Extraindo: ${projeto.pasta}...`);
    const inicio = Date.now();
    const { ambientes, aviso } = await extrairAmbientesDaPlanta(projeto);
    const duracao = ((Date.now() - inicio) / 1000).toFixed(1);

    if (aviso) {
      console.log(`   ⚠️  ${aviso} (${duracao}s)`);
      avisos.push(aviso);
    } else {
      console.log(
        `   ✅ ${ambientes?.length ?? 0} ambientes extraídos com sucesso (${duracao}s)`,
      );
    }
    comparacoes.push(compararProjeto(projeto.gabarito, ambientes));
  }

  console.log(formatarRelatorio(comparacoes));

  if (avisos.length > 0) {
    console.log(`\nAvisos\n======\n\n${avisos.join("\n")}`);
  }
  if (erros.length > 0) {
    console.error(`\nProblemas\n=========\n\n${erros.join("\n")}`);
  }

  // Gabarito ilegível invalida a medida; ausência de projetos, não — é o estado
  // esperado enquanto a Etapa 1 não reúne os 10.
  process.exitCode = erros.some((erro) => erro.startsWith("Gabarito inválido"))
    ? 1
    : 0;
}

main().catch((erro: unknown) => {
  console.error(erro);
  process.exitCode = 1;
});
