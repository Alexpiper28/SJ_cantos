import type { Metadata } from "next";
import { pool } from "@/lib/db";
import CancionesListaCliente from "@/components/CancionesListaCliente";

export const metadata: Metadata = {
  title: "Lista de canciones",
  description: "Explora cantos liturgicos por tiempo y categoria para preparar la misa.",
};

type CancionListaItem = {
  titulo: string;
  slug: string;
  categoria: string | null;
  tiempo_liturgico: string | null;
};

type SearchParams = {
  select?: string | string[];
};

const CATEGORIAS_MISA = [
  "Entrada",
  "Perdon",
  "Gloria",
  "Aleluya",
  "Ofertorio",
  "Santo",
  "Cordero",
  "Comunion",
  "Salida",
] as const;

const TIEMPOS_LITURGICOS = [
  "Tiempo Ordinario",
  "Adviento",
  "Cuaresma",
  "Pascua",
  "Navidad",
  "Otros",
] as const;

async function getCanciones() {
  try {
    const { rows } = await pool.query<CancionListaItem>(
      `
        SELECT titulo, slug, categoria, tiempo_liturgico
        FROM canciones
        ORDER BY
          CASE LOWER(TRIM(tiempo_liturgico))
            WHEN 'adviento' THEN 1
            WHEN 'navidad' THEN 2
            WHEN 'cuaresma' THEN 3
            WHEN 'pascua' THEN 4
            WHEN 'tiempo ordinario' THEN 5
            WHEN 'ordinario' THEN 5
            ELSE 99
          END ASC,
          CASE LOWER(TRIM(categoria))
            WHEN 'entrada' THEN 1
            WHEN 'perdon' THEN 2
            WHEN 'gloria' THEN 3
            WHEN 'aleluya' THEN 4
            WHEN 'ofertorio' THEN 5
            WHEN 'santo' THEN 6
            WHEN 'cordero' THEN 7
            WHEN 'comunion' THEN 8
            WHEN 'salida' THEN 9
            ELSE 99
          END ASC,
          titulo ASC
      `
    );
    return rows ?? [];
  } catch {
    return [];
  }
}

export default async function CancionesPage({
  searchParams,
}: {
  searchParams?: Promise<SearchParams>;
}) {
  const canciones = await getCanciones();
  const params = (await searchParams) ?? {};
  const selectValue = Array.isArray(params.select) ? params.select[0] : params.select;
  const showAgregar = selectValue === "1";

  return (
    <CancionesListaCliente
      canciones={canciones}
      showAgregar={showAgregar}
      categoriasMisa={CATEGORIAS_MISA}
      tiemposLiturgicos={TIEMPOS_LITURGICOS}
    />
  );
}
