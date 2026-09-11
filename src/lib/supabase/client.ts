import { createClient, type SupabaseClient } from "@supabase/supabase-js";

let _supabaseClient: SupabaseClient | null = null;

/**
 * Retorna a instância anônima do cliente Supabase para o browser ou servidor,
 * ou null se as variáveis públicas não estiverem configuradas (ex.: build time / CI estático).
 */
export function getSupabaseClient(): SupabaseClient | null {
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

  if (!supabaseUrl || !supabaseAnonKey) {
    return null;
  }

  if (!_supabaseClient) {
    _supabaseClient = createClient(supabaseUrl, supabaseAnonKey);
  }

  return _supabaseClient;
}

// Utiliza Proxy para garantir inicialização sob demanda sem quebrar build estático.
export const supabase = new Proxy({} as SupabaseClient, {
  get(_target, prop) {
    const client = getSupabaseClient();
    if (!client) {
      throw new Error(
        "Supabase client não configurado: NEXT_PUBLIC_SUPABASE_URL ou NEXT_PUBLIC_SUPABASE_ANON_KEY ausente.",
      );
    }
    const value = (client as unknown as Record<string | symbol, unknown>)[prop];
    return typeof value === "function" ? value.bind(client) : value;
  },
});

