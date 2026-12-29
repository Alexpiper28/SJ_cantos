import { pool } from "@/lib/db";
import { NextResponse } from "next/server";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const { rows } = await pool.query("SELECT NOW() AS fecha");
    return NextResponse.json(rows);
  } catch {
    return NextResponse.json({ error: "No se pudo conectar a la base de datos" }, { status: 500 });
  }
}
