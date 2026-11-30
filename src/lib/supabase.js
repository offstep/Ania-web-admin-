import { createClient } from "@supabase/supabase-js";

// La clé publishable est conçue pour le navigateur; RLS protège les données.
const url = import.meta.env.VITE_SUPABASE_URL || "https://qdudyppzbomesyzwwpnu.supabase.co";
const key = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY || "sb_publishable_sFRH3CbGX-dN9SJU36n8Bw_DOKrjIGS";

export const isSupabaseConfigured = Boolean(url && key);
export const supabase = isSupabaseConfigured
  ? createClient(url, key, {
      auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: true },
    })
  : null;
