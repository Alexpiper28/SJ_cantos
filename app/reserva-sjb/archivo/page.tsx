import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import * as React from "react";
import AdminSongsMaintenanceClient from "@/components/admin/AdminSongsMaintenanceClient";
import AdminFlashNotice from "@/components/admin/AdminFlashNotice";
import { getAdminSessionUsername, isAdminUser, canEditSong } from "@/lib/adminAuth";
import { getAdminEditSongPath } from "@/lib/adminPaths";
import { ADMIN_LOGIN_PATH } from "@/lib/adminPaths";
import { pool } from "@/lib/db";

export const metadata: Metadata = {
  title: "Panel de canciones",
  robots: { index: false, follow: false },
};

export const dynamic = "force-dynamic";
export const revalidate = 0;

type CancionRow = {
  titulo: string;
  slug: string;
  autor: string | null;
  categoria: string | null;
  tiempo_liturgico: string | null;
  creado_por: string | null;
};

type TotalesRow = {
  total: string;
};

async function getCanciones() {
  const { rows } = await pool.query<CancionRow>(
    `
      SELECT titulo, slug, autor, categoria, tiempo_liturgico, creado_por
      FROM canciones
      ORDER BY id DESC
      LIMIT 120
    `
  );
  return rows;
}

async function getTotalCanciones() {
  const { rows } = await pool.query<TotalesRow>("SELECT COUNT(*) AS total FROM canciones");
  return Number(rows[0]?.total ?? 0);
}

function StatCard({
  label,
  shortLabel,
  value,
  icon,
  tone = "blue",
}: {
  label: string;
  shortLabel?: string;
  value: string;
  icon: React.ReactNode;
  tone?: "blue" | "amber" | "emerald";
}) {
  const toneConfig = {
    blue: {
      bg: "bg-gradient-to-br from-slate-50 via-blue-50/30 to-blue-100/50",
      border: "border-blue-200/50",
      accent: "from-blue-500 to-blue-600",
      text: "text-blue-900",
      iconBg: "bg-blue-500",
    },
    amber: {
      bg: "bg-gradient-to-br from-slate-50 via-amber-50/30 to-amber-100/50",
      border: "border-amber-200/50",
      accent: "from-amber-500 to-amber-600",
      text: "text-amber-900",
      iconBg: "bg-amber-500",
    },
    emerald: {
      bg: "bg-gradient-to-br from-slate-50 via-emerald-50/30 to-emerald-100/50",
      border: "border-emerald-200/50",
      accent: "from-emerald-500 to-emerald-600",
      text: "text-emerald-900",
      iconBg: "bg-emerald-500",
    },
  };

  const config = toneConfig[tone];

  const cardClass = "relative overflow-hidden rounded-2xl border " + config.border + " " + config.bg + " p-3 shadow-sm hover:shadow-md transition-shadow duration-300 sm:p-5";
  const labelClass = "text-[8px] sm:text-xs font-semibold uppercase tracking-[0.14em] " + config.text + " opacity-60";
  const valueClass = "mt-0.5 text-[13px] sm:text-3xl font-bold " + config.text;
  const iconDivClass = "flex-shrink-0 flex items-center justify-center w-6 h-6 sm:w-10 sm:h-10 rounded-lg " + config.iconBg + " text-white shadow-lg shadow-current/20";

  return (
    <div className={cardClass}>
      <div className="absolute top-0 right-0 w-20 h-20 sm:w-32 sm:h-32 bg-gradient-to-br from-white/60 to-transparent rounded-full -translate-y-8 translate-x-8 sm:-translate-y-12 sm:translate-x-12" />
      
      <div className="relative flex flex-col items-center gap-2 text-center sm:flex-row sm:items-start sm:justify-between sm:text-left">
        <div className="order-2 sm:order-1">
          <p className={labelClass}>
            <span className="sm:hidden">{shortLabel ?? label}</span>
            <span className="hidden sm:inline">{label}</span>
          </p>
          <p className={valueClass}>{value}</p>
        </div>
        <div className={"order-1 sm:order-2 " + iconDivClass}>
          {icon}
        </div>
      </div>
    </div>
  );
}

export default async function AdminSongsDashboard({
  searchParams,
}: {
  searchParams?: Promise<{ ok?: string; slug?: string; error?: string; deleted?: string }>;
}) {
  const sessionUsername = await getAdminSessionUsername();
  if (!sessionUsername) {
    redirect(ADMIN_LOGIN_PATH);
  }

  const params = (await searchParams) ?? {};
  const [canciones, totalCanciones] = await Promise.all([getCanciones(), getTotalCanciones()]);
  const canDelete = isAdminUser(sessionUsername);
  const cancionesConPermisos = canciones.map((cancion) => ({
    ...cancion,
    canEdit: canEditSong(sessionUsername, cancion.creado_por),
    editPath: getAdminEditSongPath(cancion.slug),
  }));

  return (
    <main className="mx-auto max-w-7xl px-3 py-6 sm:px-4 sm:py-8">
      <AdminFlashNotice />
      <section className="overflow-hidden rounded-[2rem] border border-slate-200 bg-white shadow-lg">
        <div className="border-b border-slate-200 bg-slate-50 px-4 py-6 sm:px-6 sm:py-8">
          <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
            <div className="space-y-2">
              <p className="text-xs font-semibold uppercase tracking-[0.38em] text-blue-800">Backoffice</p>
              <div className="space-y-1">
                <h1 className="text-2xl font-bold tracking-tight text-slate-950 sm:text-3xl lg:text-4xl">
                  Panel de Administraci&oacute;n
                </h1>
                <p className="hidden sm:block max-w-2xl text-sm leading-6 text-slate-600">
                  Gestiona el repertorio de cantos lit&uacute;rgicos. Agrega, edita o elimina canciones del cat&aacute;logo.
                </p>
              </div>
            </div>

            <div className="flex flex-wrap gap-3" />
          </div>
        </div>

        <div className="grid grid-cols-3 gap-2 px-4 py-4 sm:gap-3 sm:px-6 sm:py-5">
          <StatCard
            label="Sesi&oacute;n activa" 
            shortLabel="Sesi&oacute;n"
            value={sessionUsername} 
            tone="blue"
            icon={<svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" /></svg>}
          />
          <StatCard 
            label="Canciones registradas" 
            shortLabel="Canciones"
            value={String(totalCanciones)}
            icon={<svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 19V6l12-3v13M9 19c0 1.105-1.343 2-3 2s-3-.895-3-2 1.343-2 3-2 3 .895 3 2zm12-3c0 1.105-1.343 2-3 2s-3-.895-3-2 1.343-2 3-2 3 .895 3 2zM9 10l12-3" /></svg>}
          />
          <StatCard 
            label="Listado visible" 
            shortLabel="Listado"
            value={String(canciones.length) + " canciones"}
            tone="emerald"
            icon={<svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6h16M4 10h16M4 14h16M4 18h16" /></svg>}
          />
        </div>
      </section>

      <section className="mt-6">
        <div className="w-full rounded-[1.75rem] border border-slate-200 bg-white p-4 shadow-sm sm:p-6">
          <div className="mb-5">
            <div className="sm:hidden">
              <div className="flex items-start justify-between">
                <p className="text-xs font-semibold uppercase tracking-[0.28em] text-slate-500">Mantenimiento</p>
                <span className="rounded-full bg-blue-100 px-2 py-1 text-[9px] font-semibold text-blue-700">
                  &Uacute;ltimos registros
                </span>
              </div>
              <div className="mt-1 flex items-end justify-between">
                <h2 className="text-2xl font-bold text-slate-950">Actualizar</h2>
                <Link
                  href="/reserva-sjb/archivo/nueva"
                  className="inline-flex items-center justify-center rounded-xl bg-blue-700 px-2 py-1.5 text-[9px] font-semibold uppercase tracking-[0.14em] text-white transition hover:bg-blue-800 whitespace-nowrap"
                >
                  Agregar canci&oacute;n
                </Link>
              </div>
            </div>
            <div className="hidden sm:flex sm:flex-row sm:items-end sm:justify-between sm:gap-4">
              <div>
                <p className="text-xs font-semibold uppercase tracking-[0.28em] text-slate-500">Mantenimiento</p>
                <h2 className="mt-1 text-2xl font-bold text-slate-950">
                  Actualizar o eliminar
                </h2>
              </div>
              <div className="flex flex-col items-end gap-2">
                <span className="rounded-full bg-blue-100 px-3 py-1 text-xs font-semibold text-blue-700">
                  &Uacute;ltimos registros
                </span>
                <Link
                  href="/reserva-sjb/archivo/nueva"
                  className="inline-flex items-center justify-center rounded-xl bg-blue-700 px-3 py-2 text-[11px] font-semibold uppercase tracking-[0.18em] text-white transition hover:bg-blue-800 whitespace-nowrap"
                >
                  Agregar canci&oacute;n
                </Link>
              </div>
            </div>
          </div>

          <AdminSongsMaintenanceClient songs={cancionesConPermisos} canDelete={canDelete} />
        </div>
      </section>
    </main>
  );
}

