import { pool } from "@/lib/db";
import { NextResponse } from "next/server";

export async function GET() {
  const { rows } = await pool.query("SELECT NOW() AS fecha");
  return NextResponse.json(rows);
}
