import { NextResponse } from "next/server";
import { pool } from "@/lib/db";
import { getAdminSessionUsername } from "@/lib/adminAuth";
import { ADMIN_LOGIN_PATH, ADMIN_NEW_SONG_FORM_PATH, ADMIN_NEW_SONG_PATH } from "@/lib/adminPaths";
import { normalizeAudioUrl } from "@/lib/audioUrl";

function toSlug(text: string) {
  return String(text || "")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

function toNullableString(value: FormDataEntryValue | null) {
  const text = String(value ?? "").trim();
  return text.length > 0 ? text : null;
}

function categoriasFromForm(formData: FormData) {
  const values = formData
    .getAll("categoria")
    .map((value) => String(value).trim())
    .filter(Boolean);

  return values.length > 0 ? values.join(", ") : null;
}

function tiemposFromForm(formData: FormData) {
  const values = formData
    .getAll("tiempo_liturgico")
    .map((value) => String(value).trim())
    .filter(Boolean);

  return values.length > 0 ? values.join(", ") : null;
}

async function ensureUniqueSlug(baseSlug: string) {
  if (!baseSlug) return "";

  const { rows: exactRows } = await pool.query<{ slug: string }>(
    "SELECT slug FROM canciones WHERE slug = $1 LIMIT 1",
    [baseSlug]
  );
  if (!exactRows || exactRows.length === 0) return baseSlug;

  let suffix = 2;
  while (suffix <= 9999) {
    const candidate = `${baseSlug}-${suffix}`;
    const { rows } = await pool.query<{ slug: string }>(
      "SELECT slug FROM canciones WHERE slug = $1 LIMIT 1",
      [candidate]
    );
    if (!rows || rows.length === 0) return candidate;
    suffix += 1;
  }

  return `${baseSlug}-${Date.now()}`;
}

export async function POST(request: Request) {
  const adminUsername = await getAdminSessionUsername();
  if (!adminUsername) {
    return NextResponse.redirect(new URL(`${ADMIN_LOGIN_PATH}?error=sesion`, request.url), { status: 303 });
  }

  const formData = await request.formData();
  const titulo = String(formData.get("titulo") ?? "").trim();
  const letra = String(formData.get("letra") ?? "").trim();

  if (!titulo || !letra) {
    return NextResponse.redirect(
      new URL(`${ADMIN_NEW_SONG_FORM_PATH}?error=campos`, request.url),
      { status: 303 }
    );
  }

  const slugBase = String(formData.get("slug") ?? "").trim() || toSlug(titulo);
  if (!slugBase) {
    return NextResponse.redirect(
      new URL(`${ADMIN_NEW_SONG_FORM_PATH}?error=slug`, request.url),
      { status: 303 }
    );
  }

  try {
    const slug = await ensureUniqueSlug(slugBase);
    await pool.query(
      `
        INSERT INTO canciones (
          titulo, slug, autor, instrumento, tono_original, categoria, tiempo_liturgico, letra, audio_url, letra_tiempos, creado_por
        )
        VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11)
      `,
      [
        titulo,
        slug,
        toNullableString(formData.get("autor")),
        toNullableString(formData.get("instrumento")),
        toNullableString(formData.get("tono_original")),
        categoriasFromForm(formData),
        tiemposFromForm(formData),
        letra,
        normalizeAudioUrl(formData.get("audio_url")),
        toNullableString(formData.get("letra_tiempos")),
        adminUsername,
      ]
    );

    return NextResponse.redirect(
      new URL(`${ADMIN_NEW_SONG_PATH}?ok=1&action=created&slug=${encodeURIComponent(slug)}`, request.url),
      { status: 303 }
    );
  } catch {
    return NextResponse.redirect(
      new URL(`${ADMIN_NEW_SONG_FORM_PATH}?error=db`, request.url),
      { status: 303 }
    );
  }
}
