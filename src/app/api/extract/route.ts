import { NextResponse } from "next/server";

import { validatePdfFile } from "@/lib/upload/validation";
import type { ExtractApiResponse } from "@/types/upload";

export async function POST(request: Request) {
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

  const file = formData.get("file");

  if (!(file instanceof File)) {
    return NextResponse.json<ExtractApiResponse>(
      { status: "error", message: "Nenhum arquivo foi enviado." },
      { status: 400 },
    );
  }

  const validation = validatePdfFile(file);

  if (!validation.valid) {
    return NextResponse.json<ExtractApiResponse>(
      { status: "error", message: validation.message },
      { status: 400 },
    );
  }

  return NextResponse.json<ExtractApiResponse>({
    status: "ok",
    fileName: file.name,
    fileSize: file.size,
  });
}
