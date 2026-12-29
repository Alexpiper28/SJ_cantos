import { NextResponse } from "next/server";
import { clearAdminSession } from "@/lib/adminAuth";
import { ADMIN_LOGIN_PATH } from "@/lib/adminPaths";

export async function POST(request: Request) {
  await clearAdminSession();
  return NextResponse.redirect(new URL(ADMIN_LOGIN_PATH, request.url), { status: 303 });
}
