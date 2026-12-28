import { createSupabaseServerAuthClient } from "@/lib/supabase/server-auth";
import { handle, ok } from "@/lib/api/http";

export async function POST() {
  return handle(async () => {
    const auth = await createSupabaseServerAuthClient();
    const { error } = await auth.auth.signOut({ scope: "local" });
    if (error) throw new Error(`Gagal keluar: ${error.message}`);
    return ok({ signed_out: true });
  });
}