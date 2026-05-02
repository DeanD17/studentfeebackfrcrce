import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const supabaseUrl = "https://dozivzmzpczllasrjova.supabase.co";
const supabaseAnonKey = "sb_publishable_r4omrcpSNCKo-0XLKzcwQg_ean9TD85";

const isConfigured =
  supabaseUrl !== "https://YOUR_PROJECT_ID.supabase.co" &&
  supabaseAnonKey !== "YOUR_SUPABASE_ANON_KEY";

export const supabase = isConfigured
  ? createClient(supabaseUrl, supabaseAnonKey)
  : null;

export { isConfigured as isSupabaseConfigured };
