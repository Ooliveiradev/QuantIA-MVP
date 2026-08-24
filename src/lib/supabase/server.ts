import "server-only";
import { createClient } from "@supabase/supabase-js";

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL!;
const supabaseServiceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY!;

// Bypassa Row Level Security — nunca importar este módulo em código de client component.
export const supabaseAdmin = createClient(supabaseUrl, supabaseServiceRoleKey);
