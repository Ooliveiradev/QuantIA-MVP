import { NextResponse } from "next/server";
import { randomUUID } from "node:crypto";
import { z } from "zod";

import {
  reporteSchema,
  sanitizeContextoTecnico,
} from "@/lib/reporte/validation";
import { guardReporteRequest } from "@/lib/security/reporte-guard";
import { getSupabaseAdmin } from "@/lib/supabase/server";
import { getSupabaseClient } from "@/lib/supabase/client";
import { validatePdfFile } from "@/lib/upload/validation";
import type { ReporteApiResponse, ReporteInput } from "@/types/reporte";

export const runtime = "nodejs";

export async function POST(request: Request): Promise<NextResponse<ReporteApiResponse>> {
  // 1. Guarda de requisição: origem, tamanho e rate limiting por IP
  const rejection = guardReporteRequest(request);
  if (rejection) {
    return NextResponse.json(
      { status: "error", message: rejection.message },
      { status: rejection.status, headers: rejection.headers },
    );
  }

  const contentType = request.headers.get("content-type") || "";
  let rawInput: ReporteInput;
  let fileToValidate: File | null = null;

  try {
    if (contentType.includes("multipart/form-data")) {
      const formData = await request.formData();
      const tipoProblema = String(formData.get("tipoProblema") ?? "");
      const descricao = String(formData.get("descricao") ?? "");
      const consentimentoPlanta =
        formData.get("consentimentoPlanta") === "true" ||
        formData.get("consentimentoPlanta") === "on";
      const rawContexto = formData.get("contextoTecnico");

      let contextoTecnico = undefined;
      if (typeof rawContexto === "string" && rawContexto.trim().length > 0) {
        try {
          contextoTecnico = JSON.parse(rawContexto);
        } catch {
          // Ignora JSON mal formatado no contexto e deixa o validador Zod atuar
        }
      }

      const fileField = formData.get("file") || formData.get("planta");
      if (fileField instanceof File && fileField.size > 0) {
        fileToValidate = fileField;
      }

      rawInput = {
        tipoProblema: tipoProblema as ReporteInput["tipoProblema"],
        descricao,
        incluiPlanta: !!fileToValidate,
        consentimentoPlanta,
        contextoTecnico,
      };
    } else {
      const jsonBody = (await request.json().catch(() => null)) as ReporteInput | null;
      if (!jsonBody || typeof jsonBody !== "object") {
        return NextResponse.json(
          { status: "error", message: "Corpo da requisição JSON inválido." },
          { status: 400 },
        );
      }
      rawInput = jsonBody;
    }
  } catch {
    return NextResponse.json(
      { status: "error", message: "Falha ao processar os dados da requisição." },
      { status: 400 },
    );
  }

  // 2. Validação via Zod
  const validation = reporteSchema.safeParse(rawInput);
  if (!validation.success) {
    const fieldErrors = z.flattenError(validation.error).fieldErrors;
    const firstErrorMessage =
      validation.error.issues[0]?.message || "Dados de envio inválidos.";

    return NextResponse.json(
      {
        status: "error",
        message: firstErrorMessage,
        fieldErrors,
      },
      { status: 400 },
    );
  }

  const { data } = validation;

  // 3. Validação estrita do arquivo de planta caso tenha sido enviado
  let plantaNome: string | null = null;
  if (fileToValidate) {
    const metaVal = validatePdfFile(fileToValidate);
    if (!metaVal.valid) {
      return NextResponse.json(
        { status: "error", message: metaVal.message },
        { status: 400 },
      );
    }

    const pdfBuffer = Buffer.from(await fileToValidate.arrayBuffer());
    const magicVal = validatePdfFile(fileToValidate, pdfBuffer);
    if (!magicVal.valid) {
      return NextResponse.json(
        { status: "error", message: magicVal.message },
        { status: 400 },
      );
    }

    plantaNome = fileToValidate.name;
  }

  // 4. Identificação do usuário autenticado (se presente no header Authorization)
  let userId: string | null = null;
  const authHeader = request.headers.get("authorization");
  if (authHeader?.startsWith("Bearer ")) {
    const token = authHeader.slice(7).trim();
    if (token) {
      try {
        const client = getSupabaseClient();
        if (client) {
          const { data: authData } = await client.auth.getUser(token);
          if (authData?.user?.id) {
            userId = authData.user.id;
          }
        }
      } catch {
        // Token inválido ou expirado: prossegue com userId null para não perder o relato do usuário
      }
    }
  }

  const sanitizedContexto = sanitizeContextoTecnico(data.contextoTecnico);
  const reporteId = randomUUID();

  // 5. Persistência no Supabase
  try {
    const admin = getSupabaseAdmin();
    if (admin) {
      const { error: insertError } = await admin.from("reportes").insert({
        id: reporteId,
        user_id: userId,
        tipo_problema: data.tipoProblema,
        descricao: data.descricao,
        inclui_planta: data.incluiPlanta,
        consentimento_planta: data.consentimentoPlanta,
        planta_nome: plantaNome,
        contexto_tecnico: sanitizedContexto,
        status: "aberto",
      });

      if (insertError) {
        // Se houver erro de banco mas não de sistema, log defensivo
        console.error("Erro ao persistir reporte no Supabase:", insertError);
      }
    }
  } catch (err) {
    console.error("Exceção ao persistir reporte:", err);
  }

  return NextResponse.json(
    {
      status: "ok",
      message: "Relato enviado com sucesso.",
      reporteId,
    },
    { status: 201 },
  );
}
