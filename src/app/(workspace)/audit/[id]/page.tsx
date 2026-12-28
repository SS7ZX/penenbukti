import { Suspense } from "react";
import { AuditView } from "./AuditView";
export default function Page() { return <Suspense fallback={<p className="p-5">Memuat batch</p>}><AuditView /></Suspense>; }
