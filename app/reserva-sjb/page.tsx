import type { Metadata } from "next";
import Link from "next/link";
import Image from "next/image";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { getAdminSessionUsername } from "@/lib/adminAuth";
import { ADMIN_NEW_SONG_PATH } from "@/lib/adminPaths";

export const metadata: Metadata = {
  title: "Login admin",
  robots: { index: false, follow: false },
};

export default async function HiddenAdminLoginPage({
  searchParams,
}: {
  searchParams?: Promise<{ error?: string }>;
}) {
  const sessionUsername = await getAdminSessionUsername();
  if (sessionUsername) {
    redirect(ADMIN_NEW_SONG_PATH);
  }

  const canAccessLogin = (await cookies()).get("admin_entry")?.value === "1";
  if (!canAccessLogin) {
    redirect("/");
  }

  const params = (await searchParams) ?? {};
  const hasError = Boolean(params.error);

  return (
    <main className="min-h-screen flex items-center justify-center px-4 py-12 bg-gradient-to-br from-blue-50 to-blue-100">
      <div className="absolute inset-0 bg-[radial-gradient(circle_at_top_right,_oklch(0.208_0.042_265.755)_0%,_transparent_50%)] opacity-10" />
      <div className="absolute inset-0 bg-[radial-gradient(circle_at_bottom_left,_oklch(0.208_0.042_265.755)_0%,_transparent_50%)] opacity-5" />
      
      <section className="relative w-full max-w-md rounded-3xl border border-white/20 bg-white/95 backdrop-blur-xl p-8 shadow-2xl">
        <div className="text-center mb-8">
          <div className="inline-flex items-center justify-center mb-4">
            <Image
              src="/logo/logoA.svg"
              alt="CantaSJB"
              width={80}
              height={80}
              className="w-20 h-20"
            />
          </div>
          <h1 className="text-2xl font-bold text-slate-900">Panel de Administraci&oacute;n</h1>
          <p className="mt-2 text-sm text-slate-600">
            Ingresa tus credenciales para acceder
          </p>
        </div>

        {hasError ? (
          <p className="mb-6 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700 flex items-center gap-2">
            <svg className="w-5 h-5 flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
            </svg>
            Usuario o clave incorrectos
          </p>
        ) : null}

        <form action="/api/admin/login" method="post" className="space-y-5">
          <input type="hidden" name="next" value={ADMIN_NEW_SONG_PATH} />

          <label className="block space-y-2">
            <span className="text-sm font-semibold text-slate-700">Usuario</span>
            <div className="relative">
              <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none">
                <svg className="w-5 h-5 text-slate-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" />
                </svg>
              </div>
              <input
                required
                name="username"
                type="text"
                className="w-full rounded-xl border border-slate-200 bg-slate-50 pl-12 pr-4 py-3 text-sm outline-none ring-2 ring-transparent focus:ring-blue-400 focus:bg-white transition"
                placeholder="admin"
                autoCapitalize="none"
                autoCorrect="off"
              />
            </div>
          </label>

          <label className="block space-y-2">
            <span className="text-sm font-semibold text-slate-700">Clave</span>
            <div className="relative">
              <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none">
                <svg className="w-5 h-5 text-slate-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 7a2 2 0 012 2m4 0a6 6 0 01-7.743 5.743L11 17H9v2H7v2H4a1 1 0 01-1-1v-2.586a1 1 0 01.293-.707l5.964-5.964A6 6 0 1121 9z" />
                </svg>
              </div>
              <input
                required
                name="password"
                type="password"
                className="w-full rounded-xl border border-slate-200 bg-slate-50 pl-12 pr-4 py-3 text-sm outline-none ring-2 ring-transparent focus:ring-blue-400 focus:bg-white transition"
                placeholder="••••••••"
              />
            </div>
          </label>

          <button
            type="submit"
            className="inline-flex w-full items-center justify-center rounded-xl bg-blue-700 px-4 py-3.5 text-sm font-bold text-white transition hover:bg-blue-800 hover:shadow-lg hover:shadow-blue-700/20"
          >
            <svg className="w-5 h-5 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M11 16l-4-4m0 0l4-4m-4 4h14m-5 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h7a3 3 0 013 3v1" />
            </svg>
            Ingresar al Panel
          </button>
        </form>

        <div className="mt-6 pt-6 border-t border-slate-100 text-center">
          <Link href="/" className="text-sm text-slate-500 hover:text-blue-700 transition">
            ← Volver al inicio
          </Link>
        </div>
      </section>
    </main>
  );
}

