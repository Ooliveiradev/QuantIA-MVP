import { test, expect } from "./authenticated-test";
import { deleteApp, initializeApp } from "firebase-admin/app";
import { getFirestore } from "firebase-admin/firestore";

test("reporte autenticado é persistido no Firestore emulado", async ({
  context,
  baseURL,
}) => {
  const response = await context.request.post("/api/reportes", {
    headers: { Origin: baseURL! },
    data: {
      tipoProblema: "area_incorreta",
      descricao: "A área da cozinha foi lida incorretamente.",
    },
  });
  expect(response.status()).toBe(201);
  const { reporteId } = (await response.json()) as { reporteId: string };
  expect(reporteId).toBeTruthy();

  const stored = await context.request.get(
    `http://127.0.0.1:8080/v1/projects/quantia-d533b/databases/(default)/documents/reportes/${reporteId}`,
  );
  expect(stored.ok()).toBe(false); // Firestore rules reject direct client access.

  process.env.FIRESTORE_EMULATOR_HOST = "127.0.0.1:8080";
  const app = initializeApp(
    { projectId: "quantia-d533b" },
    "quantia-e2e-verify",
  );
  try {
    const document = await getFirestore(app)
      .collection("reportes")
      .doc(reporteId)
      .get();
    expect(document.exists).toBe(true);
    expect(document.get("user_id")).toBe("beta-e2e-user");
    expect(document.get("tipo_problema")).toBe("area_incorreta");
    expect(document.get("inclui_planta")).toBe(false);
  } finally {
    await deleteApp(app);
  }
});
