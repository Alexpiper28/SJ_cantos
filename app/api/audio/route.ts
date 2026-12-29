import { NextRequest } from "next/server";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(request: NextRequest) {
  const id = request.nextUrl.searchParams.get("id")?.trim();
  if (!id) {
    return new Response("Missing audio id.", { status: 400 });
  }

  const range = request.headers.get("range") ?? "";
  const driveUrl = `https://drive.google.com/uc?export=download&id=${encodeURIComponent(id)}`;

  const driveResponse = await fetch(driveUrl, {
    headers: range ? { Range: range } : undefined,
  });

  const headers = new Headers(driveResponse.headers);
  headers.set("Cache-Control", "no-store");

  return new Response(driveResponse.body, {
    status: driveResponse.status,
    headers,
  });
}
