import { NextResponse } from "next/server";
import { getBetaAccess, accessDenied } from "@/lib/auth/session";
import { guardIdentityRate } from "@/lib/auth/guards";
import { z } from "zod";

import { auditarCadeia } from "@/lib/auditor/auditor";
import { quantificarGrandezas } from "@/lib/quantificador/quantificador";
import { aplicarComposicoes } from "@/lib/composicoes/compositor";
import { GEMINI_MODEL } from "@/lib/ia/client";
import {
  extractAmbientes,
  ExtractionError,
  type ExtractionErrorCode,
} from "@/lib/ia/extract";
import { EXTRACT_AMBIENTES_PROMPT_VERSION } from "@/lib/ia/prompt";
import {
  extrairMultiDocumentos,
  type DocumentoEntradaMulti,
} from "@/lib/ia/multi-extract";
import { inferirDisciplinaPorNomeArquivo } from "@/lib/ia/disciplinas/classificador";
import { guardExtractRequest } from "@/lib/security/request-guard";
import { validatePdfFile } from "@/lib/upload/validation";
import type { ExtractApiResponse } from "@/types/upload";
import type {
  DisciplinaDocumento,
  ExtracaoMultiDocumento,
} from "@/types/multidocumento";
import type {
  FiltroResolucaoComposicao,
  ParametroProprioUsuario,
} from "@/types/composicao";

// Buffer/Node APIs são necessários para lidar com o PDF — não roda no Edge Runtime.
export const runtime = "nodejs";
export const maxDuration = 60;

// 50s deixa 10s de margem de segurança antes do encerramento forçado da plataforma em 60s (issue #78).
const GEMINI_TIMEOUT_MS = 50_000;

const parametrosPropriosSchema = z.array(
  z.object({
    codigoComposicao: z.string().min(1),
    coeficienteConsumo: z.number().finite().nonnegative().optional(),
    margemPerda: z.number().finite().min(0).max(1).optional(),
    descricaoCustomizada: z.string().optional(),
    observacoes: z.string().optional(),
    dataCriacao: z.string().optional(),
  }),
);

const HTTP_STATUS_BY_ERROR_CODE: Record<ExtractionErrorCode, number> = {
  EMPTY_RESPONSE: 502,
  INVALID_JSON: 502,
  // Modelo indisponível é erro de configuração do servidor, não falha do upstream.
  MODEL_NOT_FOUND: 500,
  NO_AMBIENTES_FOUND: 422,
  RATE_LIMITED: 429,
  SCHEMA_MISMATCH: 422,
  TIMEOUT: 504,
  UPSTREAM_ERROR: 502,
};

export async function POST(request: Request) {
  // Antes de qualquer leitura do corpo: origem, tamanho e limite por IP (#67).
  const rejection = guardExtractRequest(request);

  if (rejection) {
    return NextResponse.json<ExtractApiResponse>(
      { status: "error", message: rejection.message },
      { status: rejection.status, headers: rejection.headers },
    );
  }

  const access = await getBetaAccess();
  if (!access.authorized) return accessDenied(access);
  const identityRejection = guardIdentityRate(access.userId, "extract");
  if (identityRejection) return identityRejection;

  let formData: FormData;

  try {
    formData = await request.formData();
  } catch {
    return NextResponse.json<ExtractApiResponse>(
      {
        status: "error",
        message: "Não foi possível processar o arquivo enviado.",
      },
      { status: 400 },
    );
  }

  const multiFiles = formData
    .getAll("files")
    .filter((f): f is File => f instanceof File);
  const singleFile = formData.get("file");
  const files: File[] =
    multiFiles.length > 0
      ? multiFiles
      : singleFile instanceof File
        ? [singleFile]
        : [];

  if (files.length === 0) {
    return NextResponse.json<ExtractApiResponse>(
      { status: "error", message: "Nenhum arquivo foi enviado." },
      { status: 400 },
    );
  }

  // Mapeamento opcional de disciplinas enviado pelo cliente
  let mapaDisciplinas: Record<string, DisciplinaDocumento> = {};
  const disciplinasRaw = formData.get("disciplinas");
  if (typeof disciplinasRaw === "string" && disciplinasRaw.trim()) {
    try {
      mapaDisciplinas = JSON.parse(disciplinasRaw);
    } catch {
      // Ignora payload malformado e utiliza inferência automática
    }
  }

  // Resolução temporal e parâmetros próprios de composições (Issue #85)
  const dataReferenciaRaw = formData.get("dataReferencia");
  const dataReferencia =
    typeof dataReferenciaRaw === "string" && dataReferenciaRaw.trim()
      ? dataReferenciaRaw.trim()
      : undefined;

  let parametrosProprios: ParametroProprioUsuario[] | undefined;
  const paramPropriosRaw = formData.get("parametrosProprios");
  if (typeof paramPropriosRaw === "string" && paramPropriosRaw.trim()) {
    try {
      const parsed = parametrosPropriosSchema.safeParse(
        JSON.parse(paramPropriosRaw),
      );
      if (!parsed.success) {
        return NextResponse.json<ExtractApiResponse>(
          { status: "error", message: "Parâmetros próprios inválidos." },
          { status: 400 },
        );
      }
      parametrosProprios = parsed.data;
    } catch {
      return NextResponse.json<ExtractApiResponse>(
        { status: "error", message: "Parâmetros próprios inválidos." },
        { status: 400 },
      );
    }
  }

  const filtroResolucao: FiltroResolucaoComposicao = {
    dataReferencia,
    parametrosProprios,
  };

  const estimativaEstruturaRaw = formData.get("estimativaEstruturaConfirmada");
  const lajeConfirmadaRaw = formData.get("lajeTrelicadaConfirmada");
  const areaLajeRaw = formData.get("areaLajeTrelicadaM2");
  const estimativaEstrutura = estimativaEstruturaRaw === "true";
  const lajeConfirmada = lajeConfirmadaRaw === "true";
  const areaLaje =
    typeof areaLajeRaw === "string" && areaLajeRaw.trim()
      ? Number(areaLajeRaw)
      : undefined;
  if (
    (estimativaEstruturaRaw !== null &&
      estimativaEstruturaRaw !== "true" &&
      estimativaEstruturaRaw !== "false") ||
    (lajeConfirmadaRaw !== null &&
      lajeConfirmadaRaw !== "true" &&
      lajeConfirmadaRaw !== "false") ||
    (lajeConfirmada &&
      (areaLaje === undefined ||
        !Number.isFinite(areaLaje) ||
        areaLaje <= 0)) ||
    (!lajeConfirmada && areaLaje !== undefined)
  ) {
    return NextResponse.json<ExtractApiResponse>(
      { status: "error", message: "Premissas estruturais inválidas." },
      { status: 400 },
    );
  }
  const premissasEstruturais = {
    estimativaEstrutura,
    areaLajeTrelicadaM2: lajeConfirmada ? areaLaje : undefined,
  };

  // Escopo de itens selecionados
  const scopeRaw = formData.get("scope");
  let scopeItemIds: import("@/types/scope").ScopeItemId[] | undefined;
  if (typeof scopeRaw === "string" && scopeRaw.trim()) {
    try {
      const parsed = JSON.parse(scopeRaw);
      if (Array.isArray(parsed)) {
        scopeItemIds = parsed.filter(
          (id): id is import("@/types/scope").ScopeItemId =>
            typeof id === "string",
        );
      }
    } catch {
      // Ignora payload malformado e utiliza o escopo padrão
    }
  }

  // Validação estrita de cada arquivo
  const documentosParaProcessar: DocumentoEntradaMulti[] = [];
  for (const file of files) {
    const metaValidation = validatePdfFile(file);
    if (!metaValidation.valid) {
      const msg =
        files.length > 1
          ? `${file.name}: ${metaValidation.message}`
          : (metaValidation.message ?? "Envie um arquivo no formato PDF.");
      return NextResponse.json<ExtractApiResponse>(
        { status: "error", message: msg },
        { status: 400 },
      );
    }

    const pdfBuffer = Buffer.from(await file.arrayBuffer());
    const magicValidation = validatePdfFile(file, pdfBuffer);
    if (!magicValidation.valid) {
      const msg =
        files.length > 1
          ? `${file.name}: ${magicValidation.message}`
          : (magicValidation.message ?? "Envie um arquivo no formato PDF.");
      return NextResponse.json<ExtractApiResponse>(
        { status: "error", message: msg },
        { status: 400 },
      );
    }

    const disciplina =
      mapaDisciplinas[file.name] || inferirDisciplinaPorNomeArquivo(file.name);

    documentosParaProcessar.push({
      buffer: pdfBuffer,
      nomeArquivo: file.name,
      tamanhoBytes: file.size,
      disciplina,
    });
  }

  try {
    const isMultiDoc = documentosParaProcessar.length > 1;

    let data: import("@/types/extraction").ExtractionResult;
    let multiDocResult: ExtracaoMultiDocumento | undefined;

    if (isMultiDoc) {
      multiDocResult = await extrairMultiDocumentos(documentosParaProcessar, {
        timeoutMs: GEMINI_TIMEOUT_MS,
      });
      data = multiDocResult.arquitetura ?? {
        ambientes: [],
        esquadrias: [],
        projeto: multiDocResult.projeto,
      };
    } else {
      // Arquivo único (Arquitetura padrão com retrocompatibilidade total)
      data = await extractAmbientes(documentosParaProcessar[0].buffer, {
        timeoutMs: GEMINI_TIMEOUT_MS,
      });
    }

    // 2. Agente Quantificador (src/lib/quantificador): medição pura das grandezas físicas
    const grandezas = quantificarGrandezas(data.ambientes, {
      peDireitoM: data.pe_direito_m ?? undefined,
      esquadrias: data.esquadrias,
      estrutural: multiDocResult?.estrutural,
      eletrico: multiDocResult?.eletrico,
      hidrossanitario: multiDocResult?.hidrossanitario,
    });

    // 3. Agente de Composições (src/lib/composicoes): conversão com perdas e composições versionadas
    const resultado = aplicarComposicoes(
      grandezas,
      {
        scopeItemIds,
        esquadrias: data.esquadrias,
        peDireitoM: data.pe_direito_m ?? undefined,
        totalAmbientesInformados: data.ambientes.length,
        filtroResolucao,
        premissasEstruturais,
      },
      data.ambientes,
    );

    // 4. Agente Auditor (src/lib/auditor): auditoria de consistência da cadeia inteira
    const inconsistencias = auditarCadeia({
      ambientes: data.ambientes,
      grandezas,
      resultado,
      divergencias: multiDocResult?.divergencias,
    });

    const nomeExibicao = isMultiDoc
      ? `${documentosParaProcessar.length} pranchas (${documentosParaProcessar.map((d) => d.disciplina).join(", ")})`
      : files[0].name;

    const tamanhoTotal = documentosParaProcessar.reduce(
      (acc, d) => acc + d.tamanhoBytes,
      0,
    );

    return NextResponse.json<ExtractApiResponse>({
      status: "ok",
      fileName: nomeExibicao,
      fileSize: tamanhoTotal,
      data,
      resultado,
      inconsistencias,
      promptVersion: EXTRACT_AMBIENTES_PROMPT_VERSION,
      modelo: GEMINI_MODEL,
      multiDocumento: multiDocResult,
      documentosProcessados: multiDocResult?.documentosProcessados,
    });
  } catch (error) {
    if (error instanceof ExtractionError) {
      return NextResponse.json<ExtractApiResponse>(
        { status: "error", message: error.message },
        { status: HTTP_STATUS_BY_ERROR_CODE[error.code] },
      );
    }
    return NextResponse.json<ExtractApiResponse>(
      { status: "error", message: "Erro inesperado ao processar o PDF." },
      { status: 500 },
    );
  }
}
