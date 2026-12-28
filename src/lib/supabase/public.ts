import "server-only";
import { createClient } from "@supabase/supabase-js";
import { requireEnv } from "../config/env";

export const createPublicClient = () =>
  createClient(requireEnv("NEXT_PUBLIC_SUPABASE_URL"), requireEnv("NEXT_PUBLIC_SUPABASE_ANON_KEY"), { auth: { persistSession: false } });
