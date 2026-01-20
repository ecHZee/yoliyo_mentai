import { createClient } from '@supabase/supabase-js';
import type { Database } from "@/types/database";

type ProductInsert =
  Database["public"]["Tables"]["products"]["Insert"];

type ProductUpdate =
  Database["public"]["Tables"]["products"]["Update"];


const SUPABASE_URL = 'https://vbzrrgjbgmxxdryfmaxk.supabase.co';
const SUPABASE_ANON_KEY = 'sb_publishable_XdXdg0oi3an7vSqh_4KQHw_q8e8xdNH';

export const supabase = createClient<Database>(SUPABASE_URL, SUPABASE_ANON_KEY);
