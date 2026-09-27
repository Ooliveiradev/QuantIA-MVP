import { readFile } from "node:fs/promises";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { PGlite } from "@electric-sql/pglite";

let db: PGlite;

beforeAll(async () => {
  db = new PGlite();
  await db.exec(`
    CREATE ROLE anon;
    CREATE ROLE authenticated;
    CREATE ROLE service_role BYPASSRLS;
    CREATE SCHEMA auth;
    CREATE TABLE auth.users (id uuid PRIMARY KEY);
    CREATE FUNCTION auth.uid() RETURNS uuid LANGUAGE sql AS
      'SELECT nullif(current_setting(''request.jwt.claim.sub'', true), '''')::uuid';
    CREATE FUNCTION auth.jwt() RETURNS jsonb LANGUAGE sql AS
      'SELECT coalesce(nullif(current_setting(''request.jwt.claims'', true), ''''), ''{}'')::jsonb';
  `);
  await db.exec(
    await readFile(
      "supabase/migrations/20260911000000_create_reportes.sql",
      "utf8",
    ),
  );
  // Supabase grants default PostgREST roles table access; emulate that baseline.
  await db.exec(
    "GRANT ALL ON public.reportes TO anon, authenticated, service_role;",
  );
  await db.exec(
    "INSERT INTO public.reportes (tipo_problema, descricao) VALUES ('outro', 'Relato anterior à migração');",
  );
  await db.exec(
    await readFile(
      "supabase/migrations/20260927000000_restrict_beta_reportes.sql",
      "utf8",
    ),
  );
}, 30_000);

afterAll(async () => {
  await db?.close();
});

describe("migração de reportes — PostgreSQL real em memória", () => {
  it("preserva relatos existentes", async () => {
    const result = await db.query<{ descricao: string }>(
      "SELECT descricao FROM public.reportes",
    );
    expect(result.rows).toEqual([{ descricao: "Relato anterior à migração" }]);
  });
  it.each(["anon", "authenticated"])(
    "bloqueia SELECT e INSERT via papel %s, mesmo alegando admin",
    async (role) => {
      await db.exec(`SET ROLE ${role};`);
      try {
        await db.query("SELECT set_config('request.jwt.claims', $1, false)", [
          JSON.stringify({
            user_metadata: { is_admin: true },
            app_metadata: { role: "admin" },
          }),
        ]);
        await expect(
          db.query("SELECT * FROM public.reportes"),
        ).rejects.toMatchObject({ code: "42501" });
        await expect(
          db.query(
            "INSERT INTO public.reportes (tipo_problema, descricao) VALUES ('outro', 'Tentativa direta')",
          ),
        ).rejects.toMatchObject({ code: "42501" });
        await expect(
          db.query("UPDATE public.reportes SET status = 'resolvido'"),
        ).rejects.toMatchObject({ code: "42501" });
      } finally {
        await db.exec("RESET ROLE");
      }
    },
  );
  it("permite a persistência pelo servidor com service_role", async () => {
    await db.exec("SET ROLE service_role");
    try {
      const result = await db.query<{ descricao: string }>(
        "INSERT INTO public.reportes (tipo_problema, descricao) VALUES ('outro', 'Registro do servidor') RETURNING descricao",
      );
      expect(result.rows[0].descricao).toBe("Registro do servidor");
    } finally {
      await db.exec("RESET ROLE");
    }
  });
});
