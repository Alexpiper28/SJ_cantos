import { pool } from "@/lib/db";
import { NextResponse } from "next/server";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const year = Number(searchParams.get("year"));
  const month = Number(searchParams.get("month"));

  if (!year || !month || month < 1 || month > 12) {
    return NextResponse.json({ error: "Parametros invalidos" }, { status: 400 });
  }

  const start = `${year}-${String(month).padStart(2, "0")}-01`;
  const nextMonth = month === 12 ? 1 : month + 1;
  const nextYear = month === 12 ? year + 1 : year;
  const end = `${nextYear}-${String(nextMonth).padStart(2, "0")}-01`;

  const { rows } = await pool.query(
    `
    SELECT 
      to_char(c.fecha_inicio, 'YYYY-MM-DD') AS fecha,
      c.celebracion,
      t.nombre AS tiempo_nombre,
      t.color AS tiempo_color
    FROM calendario_liturgico c
    JOIN tiempos_liturgicos t ON c.tiempo_id = t.id
    WHERE c.fecha_inicio >= $1 AND c.fecha_inicio < $2
    ORDER BY c.fecha_inicio ASC
    `,
    [start, end]
  );

  return NextResponse.json(rows);
}
