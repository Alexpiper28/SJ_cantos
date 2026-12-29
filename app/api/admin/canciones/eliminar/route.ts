import { NextResponse } from "next/server";
import { pool } from "@/lib/db";
import { getAdminSessionUsername, canDeleteSongs } from "@/lib/adminAuth";
import { ADMIN_LOGIN_PATH, ADMIN_NEW_SONG_PATH } from "@/lib/adminPaths";

export async function POST(request: Request) {
  const adminUsername = await getAdminSessionUsername();
  if (!adminUsername) {
    return NextResponse.redirect(new URL(`${ADMIN_LOGIN_PATH}?error=sesion`, request.url), { status: 303 });
  }

  // Only admin can delete songs
  if (!canDeleteSongs(adminUsername)) {
    return NextResponse.redirect(new URL(`${ADMIN_NEW_SONG_PATH}?error=permiso`, request.url), { status: 303 });
  }

  const formData = await request.formData();
  const slug = String(formData.get("slug") ?? "").trim();
  if (!slug) {
    return NextResponse.redirect(new URL(`${ADMIN_NEW_SONG_PATH}?error=slug`, request.url), { status: 303 });
  }

  try {
    await pool.query("DELETE FROM canciones WHERE slug = $1", [slug]);
    return NextResponse.redirect(
      new URL(`${ADMIN_NEW_SONG_PATH}?deleted=1&slug=${encodeURIComponent(slug)}`, request.url),
      { status: 303 }
    );
  } catch {
    return NextResponse.redirect(new URL(`${ADMIN_NEW_SONG_PATH}?error=db`, request.url), { status: 303 });
  }
}
