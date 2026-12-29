import { pool, getDbConfigSummary } from "@/lib/db";
import { NextResponse } from "next/server";

export const dynamic = "force-dynamic";

export async function GET() {
  const config = getDbConfigSummary();
  const start = Date.now();
  try {
    const { rows } = await pool.query("SELECT NOW() AS fecha");
    return NextResponse.json({ ok: true, ms: Date.now() - start, config, rows });
  } catch (error) {
    const err = error as { name?: string; code?: string; message?: string };
    return NextResponse.json(
      {
        ok: false,
        ms: Date.now() - start,
        config,
        error: { name: err.name, code: err.code, message: err.message },
      },
      { status: 500 }
    );
  }
}
