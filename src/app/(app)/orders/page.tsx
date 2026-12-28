import { redirect } from "next/navigation";
import { OrdersManagementTable } from "@/components/orders/OrdersManagementTable";
import { getAuthContext } from "@/lib/auth/session";

export default async function OrdersPage() {
  const context = await getAuthContext();
  if (!context) redirect("/login");
  if (context.isPlatformAdmin) redirect("/admin");
  if (!context.activeMembership || !context.organization) redirect("/dashboard");

  return <OrdersManagementTable canUpdate={context.activeMembership.role === "org_owner" || context.activeMembership.role === "operator"} />;
}