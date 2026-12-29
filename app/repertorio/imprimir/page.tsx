import { Suspense } from "react";
import ImprimirRepertorioCliente from "./ImprimirRepertorioCliente";

export default function RepertorioImprimirPage() {
  return (
    <Suspense fallback={null}>
      <ImprimirRepertorioCliente />
    </Suspense>
  );
}
