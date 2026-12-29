import type { Metadata } from "next";
import RepertorioCliente from "./RepertorioCliente";

export const metadata: Metadata = {
  title: "Repertorio",
  description: "Organiza y prepara el repertorio de cantos liturgicos para la celebracion.",
};

export default function RepertorioPage() {
  return <RepertorioCliente />;
}
