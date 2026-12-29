import type { Metadata } from "next";
import CalendarioLiturgicoCliente from "./CalendarioLiturgicoCliente";
import { pool } from "@/lib/db";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Inicio",
  description: "Calendario liturgico del dia y canciones recomendadas para la misa.",
};

type TiempoLiturgico = {
  nombre: string;
  color: string;
  celebracion: string;
};

type TiempoLiturgicoRow = Partial<TiempoLiturgico>;

type CancionRecomendada = {
  titulo: string;
  slug: string;
};

const TIEMPO_POR_DEFECTO: TiempoLiturgico = {
  nombre: "No definido",
  color: "gray",
  celebracion: "",
};

async function getTiempoLiturgico() {
  try {
    const { rows } = await pool.query<TiempoLiturgicoRow>(`
      SELECT t.nombre, t.color, c.celebracion
      FROM calendario_liturgico c
      JOIN tiempos_liturgicos t ON c.tiempo_id = t.id
      WHERE CURRENT_DATE BETWEEN c.fecha_inicio AND c.fecha_fin
      LIMIT 1
    `);

    const row = rows?.[0];

    return {
      nombre: typeof row?.nombre === "string" ? row.nombre : TIEMPO_POR_DEFECTO.nombre,
      color: typeof row?.color === "string" ? row.color : TIEMPO_POR_DEFECTO.color,
      celebracion:
        typeof row?.celebracion === "string" ? row.celebracion : TIEMPO_POR_DEFECTO.celebracion,
    };
  } catch {
    return TIEMPO_POR_DEFECTO;
  }
}

async function getCancionesRecomendadas() {
  try {
    const { rows } = await pool.query<CancionRecomendada>(
      "SELECT titulo, slug FROM canciones ORDER BY id DESC LIMIT 8"
    );
    return rows ?? [];
  } catch {
    return [];
  }
}

export default async function Home() {
  const tiempo = await getTiempoLiturgico();
  const canciones = await getCancionesRecomendadas();

  return <CalendarioLiturgicoCliente tiempo={tiempo} canciones={canciones} />;
}

