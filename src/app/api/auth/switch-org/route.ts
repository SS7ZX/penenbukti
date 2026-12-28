import { z } from "zod";
import { handle, jsonBody, ok } from "@/lib/api/http";
import { switchActiveOrganization } from "@/lib/auth/session";

export async function POST(request: Request) {
  return handle(async () => {
    const { org_id } = z.object({ org_id: z.uuid() }).parse(await jsonBody(request));
    const context = await switchActiveOrganization(org_id);
    return ok({ active_org_id: context.profile.active_org_id, active_role: context.role });
  });
}