import { NextResponse } from "next/server";
import { isAdminAllowed, setAdminSession } from "@/lib/adminAuth";
import { ADMIN_LOGIN_PATH, ADMIN_NEW_SONG_PATH } from "@/lib/adminPaths";

export async function POST(request: Request) {
  const formData = await request.formData();
  const username = String(formData.get("username") ?? "");
  const password = String(formData.get("password") ?? "");
  const nextPath = String(formData.get("next") ?? ADMIN_NEW_SONG_PATH);

  if (!isAdminAllowed(username, password)) {
    const url = new URL(`${ADMIN_LOGIN_PATH}?error=credenciales`, request.url);
    return NextResponse.redirect(url, { status: 303 });
  }

  await setAdminSession(username);
  const safePath = nextPath.startsWith("/") ? nextPath : ADMIN_NEW_SONG_PATH;
  return NextResponse.redirect(new URL(safePath, request.url), { status: 303 });
}
