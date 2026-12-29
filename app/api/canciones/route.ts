import { NextResponse } from "next/server";
import { pool } from "@/lib/db";

export const dynamic = "force-dynamic";

type CancionListaItem = {
  titulo: string;
  slug: string;
  categoria: string | null;
  tiempo_liturgico: string | null;
};

export async function GET() {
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
    return NextResponse.json({ songs: rows ?? [] });
  } catch {
    return NextResponse.json({ songs: [], error: "No se pudieron cargar las canciones" }, { status: 500 });
  }
}
