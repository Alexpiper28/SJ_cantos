"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import EstadoCategoriasPendientes from "@/components/EstadoCategoriasPendientes";
import RepertorioToggleButton from "@/components/RepertorioToggleButton";
import {
  categoriasLiturgicasDesdeTexto,
  etiquetaCategoria,
  hasCategoriaLiturgica,
  normalizarTexto,
} from "@/lib/categorias";
import { addCustomSongToBlock } from "@/lib/repertorio";

type CancionListaItem = {
  titulo: string;
  slug: string;
  categoria: string | null;
  tiempo_liturgico: string | null;
};

type Props = {
  canciones: CancionListaItem[];
  showAgregar: boolean;
  categoriasMisa: readonly string[];
  tiemposLiturgicos: readonly string[];
};

export default function CancionesListaCliente({
  canciones,
  showAgregar,
  categoriasMisa,
  tiemposLiturgicos,
}: Props) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const inputRef = React.useRef<HTMLInputElement | null>(null);
  const [query, setQuery] = React.useState("");
  const [mobileSearchOpen, setMobileSearchOpen] = React.useState(false);
  const [placeholderText, setPlaceholderText] = React.useState("Buscar...");
  const blockSlug = searchParams.get("block") ?? "";
  const returnPath = searchParams.get("return") ?? "/repertorio";
  const isBlockMode = showAgregar && Boolean(blockSlug);

  const toggleMobileSearch = () => {
    setMobileSearchOpen((prev) => {
      return !prev;
    });
  };

  React.useEffect(() => {
    if (mobileSearchOpen && inputRef.current) {
      inputRef.current.focus();
    }
  }, [mobileSearchOpen]);

  React.useEffect(() => {
    const updatePlaceholder = () => {
      if (typeof window === "undefined") return;
      const isDesktop = window.matchMedia("(min-width: 640px)").matches;
      setPlaceholderText(isDesktop ? "Buscar cancion por titulo, categoria o tiempo" : "Buscar...");
    };

    updatePlaceholder();
    window.addEventListener("resize", updatePlaceholder);
    return () => window.removeEventListener("resize", updatePlaceholder);
  }, []);

  const cancionesFiltradas = React.useMemo(() => {
    const normalizedQuery = normalizarTexto(query);
    if (!normalizedQuery) return canciones;

    return canciones.filter((cancion) => {
      const fields = [
        cancion.titulo,
        cancion.slug,
        cancion.categoria ?? "",
        cancion.tiempo_liturgico ?? "",
      ].join(" ");
      return normalizarTexto(fields).includes(normalizedQuery);
    });
  }, [canciones, query]);

  const cancionesPorTiempo = React.useMemo(() => {
    return tiemposLiturgicos.map((tiempo) => {
      const cancionesDeTiempo = cancionesFiltradas.filter((cancion) => {
        const tiemposCancion = String(cancion.tiempo_liturgico ?? "")
          .split(/[,;/|]+/)
          .map((value) => normalizarTexto(value))
          .filter(Boolean);
        if (tiempo === "Otros") {
          return tiemposCancion.some((value) => value.includes(normalizarTexto("Todo el ano liturgico")));
        }
        return tiemposCancion.includes(normalizarTexto(tiempo));
      });

      const cancionesPorCategoria = categoriasMisa.map((categoria) => {
        const cancionesDeCategoria = cancionesDeTiempo.filter((cancion) =>
          hasCategoriaLiturgica(cancion.categoria, categoria)
        );
        return { categoria, canciones: cancionesDeCategoria };
      });

      return { tiempo, cancionesPorCategoria };
    });
  }, [cancionesFiltradas, categoriasMisa, tiemposLiturgicos]);

  const hasQuery = query.trim().length > 0;

  const handleAddToBlock = React.useCallback(
    (slug: string, titulo: string) => {
      if (!blockSlug) return;
      addCustomSongToBlock(blockSlug, titulo, slug);

      const params = new URLSearchParams();
      params.set("added", "1");
      params.set("block", blockSlug);
      const joiner = returnPath.includes("?") ? "&" : "?";
      router.push(`${returnPath}${joiner}${params.toString()}`);
    },
    [blockSlug, returnPath, router]
  );

  return (
    <main className="bg-slate-50 px-4 py-8">
      <div className="mx-auto max-w-5xl space-y-6">
        <header className="sticky top-[3.75rem] z-40 rounded-2xl border border-slate-200/80 bg-white/95 p-4 shadow-sm backdrop-blur sm:top-[4.5rem] sm:p-6">
          <div className="flex flex-col gap-4 sm:gap-6">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
              <div>
                <p className="text-xs uppercase tracking-[0.3em] text-slate-500">Repertorio</p>
                <div className="mt-1 flex w-full items-center gap-2">
                  <h1 className="text-xl font-semibold text-slate-900 sm:text-2xl md:text-3xl">Lista de canciones</h1>
                  <button
                    type="button"
                    onClick={toggleMobileSearch}
                    className="ml-auto inline-flex items-center gap-2 rounded-full border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-600 transition hover:bg-slate-100 sm:hidden"
                  >
                    {mobileSearchOpen ? (
                      <svg className="h-3.5 w-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                      </svg>
                    ) : (
                      <svg className="h-3.5 w-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-4.35-4.35m1.1-4.65a7.5 7.5 0 11-15 0 7.5 7.5 0 0115 0z" />
                      </svg>
                    )}
                    {mobileSearchOpen ? "Ocultar" : "Buscar"}
                  </button>
                  {showAgregar ? (
                    <div className="sm:hidden">
                      <EstadoCategoriasPendientes categorias={categoriasMisa} />
                    </div>
                  ) : null}
                </div>
              </div>
              <div className="flex flex-col items-start gap-2 sm:items-end sm:text-right">
              {showAgregar ? (
                <div className="hidden sm:block">
                  <EstadoCategoriasPendientes categorias={categoriasMisa} />
                </div>
              ) : null}
              <p className="hidden max-w-md text-sm text-slate-600 sm:block sm:text-right">
                {showAgregar
                  ? "Modo seleccion: agrega cantos al repertorio."
                  : "Explora los cantos por tiempo liturgico y categoria."}
              </p>
              <button
                type="button"
                onClick={toggleMobileSearch}
                className="hidden sm:inline-flex items-center gap-2 rounded-full border border-slate-300 bg-white px-4 py-2 text-sm font-semibold text-slate-600 transition hover:bg-slate-100"
              >
                {mobileSearchOpen ? (
                  <svg className="h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                  </svg>
                ) : (
                  <svg className="h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-4.35-4.35m1.1-4.65a7.5 7.5 0 11-15 0 7.5 7.5 0 0115 0z" />
                  </svg>
                )}
                {mobileSearchOpen ? "Ocultar" : "Buscar"}
              </button>
              </div>
            </div>

            <div className={"rounded-2xl border border-slate-200 bg-slate-50 p-3 sm:p-4 " + (mobileSearchOpen ? "block" : "hidden")}>
              <div
                className={"flex flex-col gap-2 sm:flex-row sm:items-center " + (mobileSearchOpen ? "flex" : "hidden")}
              >
                <div className="relative flex-1">
                  <input
                    type="text"
                    value={query}
                    onChange={(event) => setQuery(event.target.value)}
                    placeholder={placeholderText}
                    ref={inputRef}
                    className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2.5 text-sm outline-none ring-blue-300 focus:ring sm:px-4 sm:py-3"
                  />
                  <div className="absolute right-2 top-1/2 flex -translate-y-1/2 items-center gap-2">
                    <span className="pointer-events-none text-xs text-slate-400">
                      {cancionesFiltradas.length} / {canciones.length}
                    </span>
                    {hasQuery ? (
                      <button
                        type="button"
                        onClick={() => setQuery("")}
                        className="inline-flex h-6 w-6 items-center justify-center rounded-full border border-slate-300 bg-white text-xs font-semibold text-slate-500 transition hover:bg-slate-100"
                        aria-label="Limpiar busqueda"
                      >
                        ×
                      </button>
                    ) : null}
                  </div>
                </div>
                <div className="flex gap-2" />
              </div>
              {hasQuery ? (
                <div className={"mt-2 text-xs text-slate-500 " + (mobileSearchOpen ? "block" : "hidden")}>
                  Buscando: <span className="font-semibold text-slate-700">"{query.trim()}"</span>
                </div>
              ) : null}
            </div>
          </div>
        </header>

        <section className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
          {cancionesFiltradas.length === 0 ? (
            <p className="px-3 py-4 text-sm text-slate-600">
              {hasQuery ? "No se encontraron coincidencias." : "No hay canciones registradas."}
            </p>
          ) : hasQuery ? (
            <div className="space-y-3">
              <div className="flex items-center justify-between gap-2 px-1">
                <h2 className="text-sm font-semibold uppercase tracking-[0.22em] text-slate-500">Resultados</h2>
                <span className="rounded-full bg-slate-100 px-2.5 py-1 text-xs font-semibold text-slate-600">
                  {cancionesFiltradas.length} encontradas
                </span>
              </div>
              <div className="grid gap-3 sm:grid-cols-2">
                {cancionesFiltradas.map((cancion) => {
                  const categorias = categoriasLiturgicasDesdeTexto(cancion.categoria);

                  return (
                    <article
                      key={`result-${cancion.slug}`}
                      className="group relative rounded-xl border border-slate-200 bg-white p-4 text-slate-800 shadow-sm transition hover:-translate-y-0.5 hover:border-slate-300 hover:shadow-md"
                    >
                      <Link
                        href={`/canciones/${cancion.slug}`}
                        className="absolute inset-0 z-10 rounded-xl"
                        aria-label={`Abrir cancion ${cancion.titulo}`}
                      />

                      <div className="relative z-0 space-y-3">
                        <div className="space-y-1">
                          <p className="text-base font-semibold leading-tight text-slate-900">{cancion.titulo}</p>
                          <p className="text-xs text-slate-500">Pulsa en cualquier parte de la tarjeta para abrir.</p>
                        </div>

                        <div className="flex flex-wrap gap-2">
                          {categorias.length > 0 ? (
                            categorias.map((cat) => (
                              <span
                                key={`${cancion.slug}-${cat}`}
                                className="rounded-full bg-slate-100 px-2.5 py-1 text-xs font-medium text-slate-700"
                              >
                                {etiquetaCategoria(cat)}
                              </span>
                            ))
                          ) : (
                            <span className="rounded-full bg-slate-100 px-2.5 py-1 text-xs font-medium text-slate-700">
                              Sin categoria
                            </span>
                          )}

                          <span className="rounded-full bg-emerald-50 px-2.5 py-1 text-xs font-medium text-emerald-700">
                            {cancion.tiempo_liturgico || "Sin tiempo"}
                          </span>
                        </div>
                      </div>

                      {showAgregar ? (
                        <div className="relative z-20 mt-3 flex justify-end">
                          {isBlockMode ? (
                            <button
                              type="button"
                              onClick={() => handleAddToBlock(cancion.slug, cancion.titulo)}
                              className="inline-flex items-center justify-center rounded-full border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 transition hover:border-slate-400 hover:bg-slate-50"
                            >
                              Agregar al bloque
                            </button>
                          ) : (
                            <RepertorioToggleButton
                              categoriaContexto={categorias.length === 1 ? categorias[0] : undefined}
                              mode="addOnly"
                              item={{
                                slug: cancion.slug,
                                titulo: cancion.titulo,
                                categoria: cancion.categoria,
                                tiempo_liturgico: cancion.tiempo_liturgico,
                              }}
                            />
                          )}
                        </div>
                      ) : null}
                    </article>
                  );
                })}
              </div>
            </div>
          ) : (
            <div className="space-y-5">
              {cancionesPorTiempo.map((grupo) => (
                <details key={grupo.tiempo} className="rounded-xl border border-slate-200 bg-white" open={false}>
                  <summary className="flex cursor-pointer list-none items-center justify-between gap-3 px-4 py-3">
                    <span className="text-sm font-semibold uppercase tracking-wide text-slate-700">{grupo.tiempo}</span>
                    <span className="rounded-full bg-slate-100 px-2 py-1 text-xs font-semibold text-slate-600">
                      {grupo.cancionesPorCategoria.reduce((acc, c) => acc + c.canciones.length, 0)} canciones
                    </span>
                  </summary>

                  <div className="border-t border-slate-200 px-4 py-4">
                    {grupo.cancionesPorCategoria.every((t) => t.canciones.length === 0) ? (
                      <p className="rounded-xl border border-dashed border-slate-300 px-3 py-2 text-xs text-slate-500">
                        No hay canciones en este tiempo liturgico.
                      </p>
                    ) : (
                      <div className="space-y-4">
                        {grupo.cancionesPorCategoria
                          .filter((bloqueCategoria) => bloqueCategoria.canciones.length > 0)
                          .map((bloqueCategoria) => (
                            <div key={`${grupo.tiempo}-${bloqueCategoria.categoria}`} className="space-y-2">
                              <h3 className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                                {bloqueCategoria.categoria} ({bloqueCategoria.canciones.length})
                              </h3>

                              <div className="grid gap-3 sm:grid-cols-2">
                                {bloqueCategoria.canciones.map((cancion) => {
                                  const categorias = categoriasLiturgicasDesdeTexto(cancion.categoria);

                                  return (
                                    <article
                                      key={`${bloqueCategoria.categoria}-${cancion.slug}`}
                                      className="group relative rounded-xl border border-slate-200 bg-white p-4 text-slate-800 shadow-sm transition hover:-translate-y-0.5 hover:border-slate-300 hover:shadow-md"
                                    >
                                      <Link
                                        href={`/canciones/${cancion.slug}`}
                                        className="absolute inset-0 z-10 rounded-xl"
                                        aria-label={`Abrir cancion ${cancion.titulo}`}
                                      />

                                      <div className="relative z-0 space-y-3">
                                        <div className="space-y-1">
                                          <p className="text-base font-semibold leading-tight text-slate-900">{cancion.titulo}</p>
                                          <p className="text-xs text-slate-500">Pulsa en cualquier parte de la tarjeta para abrir.</p>
                                        </div>

                                        <div className="flex flex-wrap gap-2">
                                          {categorias.length > 0 ? (
                                            categorias.map((cat) => (
                                              <span
                                                key={`${cancion.slug}-${cat}`}
                                                className="rounded-full bg-slate-100 px-2.5 py-1 text-xs font-medium text-slate-700"
                                              >
                                                {etiquetaCategoria(cat)}
                                              </span>
                                            ))
                                          ) : (
                                            <span className="rounded-full bg-slate-100 px-2.5 py-1 text-xs font-medium text-slate-700">
                                              Sin categoria
                                            </span>
                                          )}

                                          <span className="rounded-full bg-emerald-50 px-2.5 py-1 text-xs font-medium text-emerald-700">
                                            {cancion.tiempo_liturgico || "Sin tiempo"}
                                          </span>
                                        </div>
                                      </div>

                                      {showAgregar ? (
                                        <div className="relative z-20 mt-3 flex justify-end">
                                          {isBlockMode ? (
                                            <button
                                              type="button"
                                              onClick={() => handleAddToBlock(cancion.slug, cancion.titulo)}
                                              className="inline-flex items-center justify-center rounded-full border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 transition hover:border-slate-400 hover:bg-slate-50"
                                            >
                                              Agregar al bloque
                                            </button>
                                          ) : (
                                            <RepertorioToggleButton
                                              categoriaContexto={bloqueCategoria.categoria}
                                              mode="addOnly"
                                              item={{
                                                slug: cancion.slug,
                                                titulo: cancion.titulo,
                                                categoria: cancion.categoria,
                                                tiempo_liturgico: cancion.tiempo_liturgico,
                                              }}
                                            />
                                          )}
                                        </div>
                                      ) : null}
                                    </article>
                                  );
                                })}
                              </div>
                            </div>
                          ))}
                      </div>
                    )}
                  </div>
                </details>
              ))}
            </div>
          )}
        </section>
      </div>
    </main>
  );
}
