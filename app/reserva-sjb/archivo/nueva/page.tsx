import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import CategoriaMultiSelect from "@/components/admin/CategoriaMultiSelect";
import AudioUrlInput from "@/components/admin/AudioUrlInput";
import { getAdminSessionUsername } from "@/lib/adminAuth";
import { ADMIN_LOGIN_PATH, ADMIN_NEW_SONG_PATH } from "@/lib/adminPaths";

export const metadata: Metadata = {
  title: "Agregar cancion",
  robots: { index: false, follow: false },
};

const CATEGORIAS_MISA = [
  "Entrada",
  "Perdon",
  "Gloria",
  "Aleluya",
  "Ofertorio",
  "Santo",
  "Cordero",
  "Comunion",
  "Salida",
] as const;

const TIEMPOS_LITURGICOS = [
  "Tiempo Ordinario",
  "Adviento",
  "Cuaresma",
  "Pascua",
  "Navidad",
  "Todo el ano liturgico",
] as const;

export default async function AdminNewSongPage({
  searchParams,
}: {
  searchParams?: Promise<{ ok?: string; slug?: string; error?: string }>;
}) {
  const sessionUsername = await getAdminSessionUsername();
  if (!sessionUsername) {
    redirect(ADMIN_LOGIN_PATH);
  }

  const params = (await searchParams) ?? {};

  return (
    <main className="mx-auto max-w-4xl px-3 py-6 sm:px-4 sm:py-8">
      <section className="overflow-hidden rounded-[2rem] border border-slate-200 bg-white shadow-lg">
        <div className="border-b border-slate-200 bg-slate-50 px-4 py-6 sm:px-6 sm:py-8">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <p className="text-xs font-semibold uppercase tracking-[0.38em] text-blue-800">Registro</p>
              <h1 className="mt-1 text-2xl font-bold tracking-tight text-slate-950 sm:text-3xl">
                Agregar nueva canci&oacute;n
              </h1>
              <p className="mt-2 text-sm text-slate-600">
                Completa el formulario para guardar una nueva canci&oacute;n en el cat&aacute;logo.
              </p>
            </div>

            <Link
              href={ADMIN_NEW_SONG_PATH}
              className="inline-flex items-center justify-center rounded-xl border border-slate-200 bg-white px-4 py-2 text-xs font-semibold uppercase tracking-[0.2em] text-slate-700 transition hover:bg-slate-100"
            >
              Volver al panel
            </Link>
          </div>
        </div>

        <div className="px-4 py-5 sm:px-6 sm:py-6">
          {params.ok === "1" ? (
            <p className="mb-4 rounded-2xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-700">
              Cancion guardada correctamente.
              {params.slug ? (
                <>
                  {" "}
                  <Link className="font-semibold underline" href={"/canciones/" + params.slug}>
                    Ver cancion
                  </Link>
                </>
              ) : null}
            </p>
          ) : null}

          {params.error ? (
            <p className="mb-4 rounded-2xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">
              {params.error === "campos" && "Completa al menos titulo y letra."}
              {params.error === "slug" && "No se pudo generar un slug valido."}
              {params.error === "db" && "No se pudo completar la operacion en la base de datos."}
              {params.error === "permiso" && "No tienes permiso para realizar esta accion."}
            </p>
          ) : null}

          <form action="/api/admin/canciones" method="post" className="space-y-4 sm:space-y-5">
            <div className="grid gap-3 sm:grid-cols-2 sm:gap-4">
              <label className="block min-w-0 space-y-1.5 sm:col-span-2">
                <span className="text-sm font-medium text-slate-700">T&iacute;tulo *</span>
                <input required name="titulo" className="w-full rounded-2xl border border-slate-300 px-3 py-2.5 text-sm outline-none ring-blue-300 focus:ring sm:px-4 sm:py-3" />
              </label>
              <label className="block min-w-0 space-y-1.5">
                <span className="text-sm font-medium text-slate-700">Slug (opcional)</span>
                <input name="slug" placeholder="se-genera-automatico" className="w-full rounded-2xl border border-slate-300 px-3 py-2.5 text-sm outline-none ring-blue-300 focus:ring sm:px-4 sm:py-3" />
              </label>
              <label className="block min-w-0 space-y-1.5">
                <span className="text-sm font-medium text-slate-700">Autor</span>
                <input name="autor" className="w-full rounded-2xl border border-slate-300 px-3 py-2.5 text-sm outline-none ring-blue-300 focus:ring sm:px-4 sm:py-3" />
              </label>
              <label className="block min-w-0 space-y-1.5">
                <span className="text-sm font-medium text-slate-700">Instrumento</span>
                <input name="instrumento" placeholder="Guitarra" className="w-full rounded-2xl border border-slate-300 px-3 py-2.5 text-sm outline-none ring-blue-300 focus:ring sm:px-4 sm:py-3" />
              </label>
              <label className="block min-w-0 space-y-1.5">
                <span className="text-sm font-medium text-slate-700">Tono original</span>
                <input name="tono_original" placeholder="C, Dm, G..." className="w-full rounded-2xl border border-slate-300 px-3 py-2.5 text-sm outline-none ring-blue-300 focus:ring sm:px-4 sm:py-3" />
              </label>
              <AudioUrlInput name="audio_url" />
              <label className="block min-w-0 space-y-1.5">
                <CategoriaMultiSelect
                  name="categoria"
                  label="Categor&iacute;a"
                  options={CATEGORIAS_MISA}
                />
              </label>
              <label className="block min-w-0 space-y-1.5">
                <CategoriaMultiSelect
                  name="tiempo_liturgico"
                  label="Tiempo lit&uacute;rgico"
                  options={TIEMPOS_LITURGICOS}
                  helperText="Puedes seleccionar varios tiempos liturgicos."
                />
              </label>
              <label className="block min-w-0 space-y-1.5 sm:col-span-2">
                <span className="text-sm font-medium text-slate-700">Letra con acordes *</span>
                <textarea required name="letra" rows={12} placeholder="[C]Tu letra aqui..." className="w-full rounded-2xl border border-slate-300 px-3 py-2.5 text-sm outline-none ring-blue-300 focus:ring sm:rows-16 sm:px-4 sm:py-3" />
              </label>
            </div>

            <div className="flex flex-col gap-3 rounded-2xl border border-blue-200 bg-blue-50 px-3 py-3 sm:flex-row sm:items-center sm:justify-between sm:p-4">
              <p className="text-sm text-slate-600">
                La nueva canci&oacute;n se agregar&aacute; al cat&aacute;logo y quedar&aacute; lista para edici&oacute;n inmediata.
              </p>
              <button type="submit" className="inline-flex shrink-0 items-center justify-center rounded-xl bg-blue-700 px-4 py-2.5 text-sm font-bold text-white transition hover:bg-blue-800 hover:shadow-lg hover:shadow-blue-700/20 sm:px-5 sm:py-3">
                Guardar canci&oacute;n
              </button>
            </div>
          </form>
        </div>
      </section>
    </main>
  );
}
