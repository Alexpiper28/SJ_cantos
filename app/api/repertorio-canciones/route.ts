import { NextResponse } from "next/server";
import { pool } from "@/lib/db";

type CancionDB = {
  slug: string;
  titulo: string;
  autor: string | null;
  instrumento: string | null;
  tono_original: string | null;
  categoria: string | null;
  tiempo_liturgico: string | null;
  letra: string;
};

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const slugs = Array.isArray(body?.slugs) ? body.slugs : [];
    const cleanSlugs: string[] = slugs
      .filter((slug: unknown) => typeof slug === "string")
      .map((slug: string) => slug.trim())
      .filter(Boolean);

    if (cleanSlugs.length === 0) {
      return NextResponse.json({ canciones: [] });
    }

    const placeholders = cleanSlugs.map((_, index) => `$${index + 1}`).join(", ");
    const { rows } = await pool.query<CancionDB>(
      `
        SELECT slug, titulo, autor, instrumento, tono_original, categoria, tiempo_liturgico, letra
        FROM canciones
        WHERE slug IN (${placeholders})
      `,
      cleanSlugs
    );

    return NextResponse.json({ canciones: rows ?? [] });
  } catch {
    return NextResponse.json(
      { error: "No se pudo cargar el repertorio para imprimir." },
      { status: 500 }
    );
  }
}
