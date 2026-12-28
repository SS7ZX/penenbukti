import { Suspense } from "react";
import { VerifyView } from "./VerifyView";
export default function Page() { return <Suspense fallback={<p className="p-5">Memeriksa paspor</p>}><VerifyView /></Suspense>; }
