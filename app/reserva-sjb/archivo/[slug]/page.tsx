import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import Link from "next/link";
import DeleteSongButton from "@/components/admin/DeleteSongButton";
import CategoriaMultiSelect from "@/components/admin/CategoriaMultiSelect";
import AudioUrlInput from "@/components/admin/AudioUrlInput";
import LyricSyncEditor from "@/components/admin/LyricSyncEditor";
import { pool } from "@/lib/db";
import { getAdminSessionUsername, isAdminUser, canEditSong } from "@/lib/adminAuth";
import { ADMIN_LOGIN_PATH, ADMIN_NEW_SONG_PATH } from "@/lib/adminPaths";

export const metadata: Metadata = {
  title: "Actualizar cancion",
  robots: { index: false, follow: false },
};

const CATEGORIAS_MISA = ["Entrada","Perdon","Gloria","Aleluya","Ofertorio","Santo","Cordero","Comunion","Salida"] as const;
const TIEMPOS_LITURGICOS = ["Tiempo Ordinario","Adviento","Cuaresma","Pascua","Navidad","Todo el ano liturgico"] as const;

type CancionRow = {
  titulo: string; slug: string; autor: string | null; instrumento: string | null; tono_original: string | null; categoria: string | null; tiempo_liturgico: string | null; letra: string; audio_url: string | null; letra_tiempos: string | null; creado_por: string | null;
};

export default async function EditarCancionAdminPage({
  params,
  searchParams,
}: {
  params: Promise<{ slug: string }>;
  searchParams?: Promise<{ ok?: string; error?: string }>;
}) {
  const sessionUsername = await getAdminSessionUsername();
  if (!sessionUsername) redirect(ADMIN_LOGIN_PATH);

  const { slug } = await params;
  const { rows } = await pool.query<CancionRow>(
    `SELECT titulo, slug, autor, instrumento, tono_original, categoria, tiempo_liturgico, letra, audio_url, letra_tiempos, creado_por FROM canciones WHERE slug = $1 LIMIT 1`,
    [slug]
  );
  const cancion = rows[0];
  if (!cancion) notFound();

  // Check if user can edit this song
  if (!canEditSong(sessionUsername, cancion.creado_por)) {
    redirect(ADMIN_NEW_SONG_PATH + "?error=permiso");
  }

  const query = (await searchParams) ?? {};
  const categoriasSeleccionadas = String(cancion.categoria ?? "")
    .split(/[,;/|]+/)
    .map((categoria) => categoria.trim())
    .filter(Boolean);
  const tiemposSeleccionados = String(cancion.tiempo_liturgico ?? "")
    .split(/[,;/|]+/)
    .map((tiempo) => tiempo.trim())
    .filter(Boolean);

  return (
    <main className="mx-auto max-w-3xl px-4 py-8">
      <section className="mb-6 rounded-[1.75rem] border border-slate-200 bg-white p-6 shadow-lg">
        <div className="flex items-start justify-between gap-3">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.28em] text-blue-800">Edici&oacute;n</p>
            <h1 className="mt-2 text-3xl font-bold text-slate-950">Actualizar canci&oacute;n</h1>
          </div>
          <div className="flex items-center gap-2">
            <Link href={ADMIN_NEW_SONG_PATH} className="inline-flex items-center justify-center rounded-xl border border-slate-200 bg-gradient-to-b from-white to-slate-50 px-3 py-2.5 text-sm font-medium text-slate-600 shadow-sm transition-all hover:border-slate-300 hover:from-slate-50 hover:to-white hover:text-slate-800 hover:shadow-md">
              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 19l-7-7m0 0l7-7m-7 7h18" />
              </svg>
            </Link>
          </div>
        </div>
      </section>

      {query.ok === "1" ? <p className="mb-4 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-700 flex items-center gap-2">
        <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
        </svg>
        Canci&oacute;n actualizada correctamente.
      </p> : null}
      {query.error ? (
        <p className="mb-4 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700 flex items-center gap-2">
          <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
          </svg>
          {query.error === "campos" && "Completa al menos t&iacute;tulo y letra."}
          {query.error === "slug" && "No se pudo usar el slug solicitado."}
          {query.error === "duplicado" && "El slug ya pertenece a otra canci&oacute;n."}
          {query.error === "db" && "No se pudo actualizar la canci&oacute;n."}
          {query.error === "permiso" && "No tienes permiso para editar esta canci&oacute;n."}
          {query.error === "notfound" && "La canci&oacute;n no fue encontrada."}
        </p>
      ) : null}

      <form action="/api/admin/canciones/actualizar" method="post" className="space-y-4 rounded-[1.75rem] border border-slate-200 bg-white p-6 shadow-sm">
        <input type="hidden" name="original_slug" value={cancion.slug} />
        <div className="grid gap-4 sm:grid-cols-2">
          <label className="block space-y-1 sm:col-span-2"><span className="text-sm font-semibold text-slate-700">T&iacute;tulo *</span><input required name="titulo" defaultValue={cancion.titulo} className="w-full rounded-xl border border-slate-300 px-4 py-3 text-sm outline-none ring-blue-300 focus:ring" /></label>
          <label className="block space-y-1"><span className="text-sm font-semibold text-slate-700">Slug (opcional)</span><input name="slug" defaultValue={cancion.slug} className="w-full rounded-xl border border-slate-300 px-4 py-3 text-sm outline-none ring-blue-300 focus:ring" /></label>
          <label className="block space-y-1"><span className="text-sm font-semibold text-slate-700">Autor</span><input name="autor" defaultValue={cancion.autor ?? ""} className="w-full rounded-xl border border-slate-300 px-4 py-3 text-sm outline-none ring-blue-300 focus:ring" /></label>
          <label className="block space-y-1"><span className="text-sm font-semibold text-slate-700">Instrumento</span><input name="instrumento" defaultValue={cancion.instrumento ?? ""} className="w-full rounded-xl border border-slate-300 px-4 py-3 text-sm outline-none ring-blue-300 focus:ring" /></label>
          <label className="block space-y-1"><span className="text-sm font-semibold text-slate-700">Tono original</span><input name="tono_original" defaultValue={cancion.tono_original ?? ""} className="w-full rounded-xl border border-slate-300 px-4 py-3 text-sm outline-none ring-blue-300 focus:ring" /></label>
          <AudioUrlInput name="audio_url" defaultValue={cancion.audio_url ?? ""} />
          <label className="block space-y-1">
            <CategoriaMultiSelect
              name="categoria"
              label="Categor&iacute;a"
              options={CATEGORIAS_MISA}
              defaultSelected={categoriasSeleccionadas}
            />
          </label>
          <label className="block space-y-1">
            <CategoriaMultiSelect
              name="tiempo_liturgico"
              label="Tiempo lit&uacute;rgico"
              options={TIEMPOS_LITURGICOS}
              defaultSelected={tiemposSeleccionados}
              helperText="Puedes seleccionar varios tiempos liturgicos."
            />
          </label>
          <label className="block space-y-1 sm:col-span-2"><span className="text-sm font-semibold text-slate-700">Letra con acordes *</span><textarea required name="letra" rows={16} defaultValue={cancion.letra} className="w-full rounded-xl border border-slate-300 px-4 py-3 text-sm outline-none ring-blue-300 focus:ring font-mono" /></label>
        </div>
        <LyricSyncEditor letra={cancion.letra} audioUrl={cancion.audio_url} defaultTimings={cancion.letra_tiempos} />
        <div className="flex flex-col gap-2 pt-2 sm:flex-row sm:items-center sm:gap-3">
          <button type="submit" className="inline-flex w-full items-center justify-center rounded-xl bg-blue-700 px-6 py-3 text-sm font-bold text-white transition hover:bg-blue-800 hover:shadow-lg hover:shadow-blue-700/20 sm:w-auto">
            Actualizar
          </button>
          <Link href={ADMIN_NEW_SONG_PATH} className="inline-flex w-full items-center justify-center rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 transition hover:bg-slate-50 sm:w-auto">
            Cancelar
          </Link>
          {isAdminUser(sessionUsername) && (
            <div className="w-full sm:ml-auto sm:w-auto">
              <DeleteSongButton action="/api/admin/canciones/eliminar" slug={cancion.slug} />
            </div>
          )}
        </div>
      </form>
    </main>
  );
}
