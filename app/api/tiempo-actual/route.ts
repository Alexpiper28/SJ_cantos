import { pool } from "@/lib/db";
import { NextResponse } from "next/server";

export const dynamic = "force-dynamic";

export async function GET() {
  const { rows } = await pool.query(`
    SELECT t.nombre, t.color, c.celebracion
    FROM calendario_liturgico c
    JOIN tiempos_liturgicos t ON c.tiempo_id = t.id
    WHERE CURRENT_DATE BETWEEN c.fecha_inicio AND c.fecha_fin
    LIMIT 1
  `);

  if (rows.length === 0) {
    return NextResponse.json({
      nombre: "No definido",
      color: "gray",
      celebracion: ""
    });
  }

  return NextResponse.json(rows[0]);
}
