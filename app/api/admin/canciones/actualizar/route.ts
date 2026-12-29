import { NextResponse } from "next/server";
import { pool } from "@/lib/db";
import { getAdminSessionUsername, canEditSong } from "@/lib/adminAuth";
import { ADMIN_LOGIN_PATH, getAdminEditSongPath, ADMIN_NEW_SONG_PATH } from "@/lib/adminPaths";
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

type ExistingSlugRow = {
  slug: string;
};

type CancionRow = {
  slug: string;
  creado_por: string | null;
  titulo: string;
};

export async function POST(request: Request) {
  const adminUsername = await getAdminSessionUsername();
  if (!adminUsername) {
    return NextResponse.redirect(new URL(`${ADMIN_LOGIN_PATH}?error=sesion`, request.url), { status: 303 });
  }

  const formData = await request.formData();
  const originalSlug = String(formData.get("original_slug") ?? "").trim();
  const titulo = String(formData.get("titulo") ?? "").trim();
  const letra = String(formData.get("letra") ?? "").trim();

  if (!originalSlug || !titulo || !letra) {
    return NextResponse.redirect(
      new URL(`${getAdminEditSongPath(originalSlug)}?error=campos`, request.url),
      { status: 303 }
    );
  }

  // Check ownership - can user edit this song?
  const { rows: songRows } = await pool.query<CancionRow>(
    "SELECT slug, creado_por, titulo FROM canciones WHERE slug = $1 LIMIT 1",
    [originalSlug]
  );
  const song = songRows[0];
  
  if (!song) {
    return NextResponse.redirect(
      new URL(`${ADMIN_NEW_SONG_PATH}?error=notfound`, request.url),
      { status: 303 }
    );
  }

  // Verify permission: admin can edit any song, editor can only edit their own
  if (!canEditSong(adminUsername, song.creado_por)) {
    return NextResponse.redirect(
      new URL(`${ADMIN_NEW_SONG_PATH}?error=permiso`, request.url),
      { status: 303 }
    );
  }

  const rawSlug = String(formData.get("slug") ?? "").trim();
  const shouldAutoSlug = !rawSlug || (rawSlug === originalSlug && song.titulo !== titulo);
  const slug = shouldAutoSlug ? toSlug(titulo) : rawSlug;
  if (!slug) {
    return NextResponse.redirect(
      new URL(`${getAdminEditSongPath(originalSlug)}?error=slug`, request.url),
      { status: 303 }
    );
  }

  try {
    let finalSlug = slug;
    const { rows } = await pool.query<ExistingSlugRow>(
      "SELECT slug FROM canciones WHERE slug = $1 AND slug <> $2 LIMIT 1",
      [finalSlug, originalSlug]
    );

    if (rows.length > 0) {
      let suffix = 2;
      while (suffix <= 9999) {
        const candidate = `${slug}-${suffix}`;
        const { rows: dupe } = await pool.query<ExistingSlugRow>(
          "SELECT slug FROM canciones WHERE slug = $1 AND slug <> $2 LIMIT 1",
          [candidate, originalSlug]
        );
        if (!dupe || dupe.length === 0) {
          finalSlug = candidate;
          break;
        }
        suffix += 1;
      }

      if (finalSlug === slug && rows.length > 0) {
        return NextResponse.redirect(
          new URL(`${getAdminEditSongPath(originalSlug)}?error=duplicado`, request.url),
          { status: 303 }
        );
      }
    }

    await pool.query(
      `
        UPDATE canciones
        SET titulo = $1, slug = $2, autor = $3, instrumento = $4, tono_original = $5, categoria = $6, tiempo_liturgico = $7, letra = $8, audio_url = $9, letra_tiempos = $10
        WHERE slug = $11
      `,
      [
        titulo,
        finalSlug,
        toNullableString(formData.get("autor")),
        toNullableString(formData.get("instrumento")),
        toNullableString(formData.get("tono_original")),
        categoriasFromForm(formData),
        tiemposFromForm(formData),
        letra,
        normalizeAudioUrl(formData.get("audio_url")),
        toNullableString(formData.get("letra_tiempos")),
        originalSlug,
      ]
    );

    return NextResponse.redirect(
      new URL(`${ADMIN_NEW_SONG_PATH}?ok=1&action=updated&slug=${encodeURIComponent(finalSlug)}`, request.url),
      { status: 303 }
    );
  } catch {
    return NextResponse.redirect(
      new URL(`${getAdminEditSongPath(originalSlug)}?error=db`, request.url),
      { status: 303 }
    );
  }
}
