"use client";

import Link from "next/link";
import { useEffect, useMemo, useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import {
  categoriaAsignadaCoincide,
  clearRepertorio,
  getRepertorio,
  isSongRepertorioItem,
  createCustomRepertorioId,
  saveRepertorio,
  type RepertorioItem,
} from "@/lib/repertorio";
import { useRouter, useSearchParams } from "next/navigation";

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

export default function RepertorioCliente() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [items, setItems] = useState<RepertorioItem[]>(() => getRepertorio());
  const [customTitle, setCustomTitle] = useState("");
  const [editingSlug, setEditingSlug] = useState<string | null>(null);
  const [addedNotice, setAddedNotice] = useState<string | null>(null);
  const [mobileActionsOpen, setMobileActionsOpen] = useState(false);
  const [statsOpen, setStatsOpen] = useState(false);
  const [showReminder, setShowReminder] = useState(false);
  const statsPanelRef = useRef<HTMLDivElement | null>(null);

  const songItems = useMemo(() => items.filter(isSongRepertorioItem), [items]);
  const customBlocks = useMemo(
    () =>
      items.filter(
        (item): item is RepertorioItem & { tipo: "custom_block"; titulo: string } =>
          item.tipo === "custom_block"
      ),
    [items]
  );
  const customSongs = useMemo(
    () =>
      items.filter(
        (item): item is RepertorioItem & { tipo: "custom_song"; titulo: string; parent_slug: string } =>
          item.tipo === "custom_song"
      ),
    [items]
  );
  const hasSongs = songItems.length > 0;

  const grupos = useMemo(
    () =>
      CATEGORIAS_MISA.map(categoria => ({
        categoria,
        canciones: songItems.filter(item => categoriaAsignadaCoincide(item, categoria)),
      })),
    [songItems]
  );

  function handleRemove(slug: string, removeChildren = false) {
    const current = getRepertorio();
    let next: RepertorioItem[] = current.filter(item => item.slug !== slug);
    if (removeChildren) {
      next = next.filter(item => !(item.tipo === "custom_song" && item.parent_slug === slug));
    }
    saveRepertorio(next);
    setItems(next);
  }

  function handleClear() {
    clearRepertorio();
    setItems([]);
  }

  function handleAddCustomTitle() {
    const title = customTitle.trim();
    if (!title) return;

    if (editingSlug) {
      const next: RepertorioItem[] = items.map(item =>
        item.slug === editingSlug ? { tipo: "custom_block", slug: item.slug, titulo: title } : item
      );
      saveRepertorio(next);
      setItems(next);
      setEditingSlug(null);
      setCustomTitle("");
      return;
    }

    const next: RepertorioItem[] = [
      ...items,
      {
        tipo: "custom_block",
        slug: createCustomRepertorioId("custom"),
        titulo: title,
      },
    ];
    saveRepertorio(next);
    setItems(next);
    setCustomTitle("");
  }

  function handleEditCustom(item: RepertorioItem) {
    if (item.tipo !== "custom_block") return;
    setEditingSlug(item.slug);
    setCustomTitle(item.titulo);
  }

  function handleCancelEdit() {
    setEditingSlug(null);
    setCustomTitle("");
  }

  const categoriasConCanciones = grupos.filter(grupo => grupo.canciones.length > 0).length;
  const categoriasVacias = CATEGORIAS_MISA.length - categoriasConCanciones;
  const categoriasPendientes = grupos.filter(grupo => grupo.canciones.length === 0).map(grupo => grupo.categoria);

  useEffect(() => {
    function onPointerDown(event: MouseEvent) {
      if (!statsPanelRef.current) return;
      if (statsPanelRef.current.contains(event.target as Node)) return;
      setStatsOpen(false);
    }

    if (!statsOpen) return;

    window.addEventListener("mousedown", onPointerDown);
    return () => window.removeEventListener("mousedown", onPointerDown);
  }, [statsOpen]);

  useEffect(() => {
    if (categoriasVacias === 0 || statsOpen) {
      setShowReminder(false);
      return;
    }

    setShowReminder(true);
    const timer = window.setTimeout(() => setShowReminder(false), 4200);
    return () => window.clearTimeout(timer);
  }, [categoriasVacias, statsOpen, songItems.length]);

  useEffect(() => {
    const added = searchParams.get("added") === "1";
    if (!added) return;

    const blockSlug = searchParams.get("block");
    let message = "Cancion agregada al repertorio.";
    if (blockSlug) {
      const block = getRepertorio().find(item => item.tipo === "custom_block" && item.slug === blockSlug);
      message = block ? `Cancion agregada a "${block.titulo}".` : "Cancion agregada al bloque.";
    }

    setAddedNotice(message);

    const params = new URLSearchParams(searchParams.toString());
    params.delete("added");
    params.delete("block");
    const qs = params.toString();
    router.replace(qs ? `/repertorio?${qs}` : "/repertorio");
  }, [router, searchParams]);

  useEffect(() => {
    if (!addedNotice) return;
    const timer = window.setTimeout(() => setAddedNotice(null), 3200);
    return () => window.clearTimeout(timer);
  }, [addedNotice]);

  return (
    <main className="bg-slate-50 px-4 py-8 print:bg-white print:px-0 print:py-0">
      <div className="mx-auto max-w-6xl space-y-6">
        {addedNotice ? (
          <div className="fixed left-1/2 top-[4.5rem] z-50 w-[min(92vw,28rem)] -translate-x-1/2 rounded-2xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm font-semibold text-emerald-800 shadow-lg print:hidden">
            {addedNotice}
          </div>
        ) : null}
        <div className="sticky top-[3.75rem] z-30 rounded-3xl border border-slate-200/80 bg-white/95 p-4 shadow-sm backdrop-blur print:static print:rounded-none print:border-0 print:bg-white print:p-0 print:shadow-none sm:top-[4.5rem] sm:p-6">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div>
              <p className="text-xs uppercase tracking-[0.3em] text-slate-500">Planificacion</p>
              <h1 className="mt-1 text-xl font-semibold text-slate-900 sm:text-2xl md:text-3xl">Repertorio</h1>
              <p className="mt-1 text-xs text-slate-500 sm:hidden">Arma tu repertorio!</p>
              <p className="mt-2 hidden text-sm text-slate-600 sm:block">Arma tu repertorio!</p>
            </div>
            <div ref={statsPanelRef} className="relative ml-auto print:hidden">
              <button
                type="button"
                aria-expanded={statsOpen}
                aria-controls="repertorio-stats-panel"
                onClick={() => {
                  setShowReminder(false);
                  setStatsOpen(prev => !prev);
                }}
                className="relative inline-flex items-center justify-center rounded-full border border-slate-300 bg-white p-2 text-slate-700 transition hover:border-slate-400 hover:bg-slate-50"
              >
                <svg
                  xmlns="http://www.w3.org/2000/svg"
                  width="16"
                  height="16"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                >
                  <path d="M3 3v18h18" />
                  <path d="M7 14h2v4H7zM11 10h2v8h-2zM15 6h2v12h-2z" />
                </svg>
                <span
                  className={`absolute -right-1.5 -top-1.5 inline-flex min-w-5 items-center justify-center rounded-full px-1 text-[10px] font-bold leading-5 ${
                    categoriasVacias > 0
                      ? "bg-amber-500 text-white"
                      : "bg-emerald-500 text-white"
                  }`}
                  aria-label={`${categoriasVacias} categorias pendientes`}
                >
                  {categoriasVacias}
                </span>
              </button>
              {showReminder ? (
                <div className="absolute right-12 top-1/2 z-50 w-56 max-w-[78vw] -translate-y-1/2 rounded-xl border border-amber-200 bg-amber-50 px-3 py-2 text-xs font-medium text-amber-800 shadow-lg sm:w-64">
                  <p className="whitespace-normal leading-5">
                    Pendientes: {categoriasPendientes.join(", ")}
                  </p>
                  <div className="absolute -right-1 top-1/2 h-2 w-2 -translate-y-1/2 rotate-45 border-r border-t border-amber-200 bg-amber-50" />
                </div>
              ) : null}
              {statsOpen ? (
                <div
                  id="repertorio-stats-panel"
                  className="absolute right-0 top-full z-50 mt-2 w-[min(90vw,22rem)] rounded-2xl border border-slate-200 bg-white p-3 shadow-xl"
                >
                  <div className="grid gap-2 sm:grid-cols-3">
                    <div className="rounded-xl border border-slate-200 bg-slate-50 p-3">
                      <p className="text-[11px] uppercase tracking-wide text-slate-500">Total de cantos</p>
                      <p className="mt-1 text-xl font-semibold text-slate-900">{songItems.length}</p>
                    </div>
                    <div className="rounded-xl border border-slate-200 bg-slate-50 p-3">
                      <p className="text-[11px] uppercase tracking-wide text-slate-500">Categorias cubiertas</p>
                      <p className="mt-1 text-xl font-semibold text-emerald-700">{categoriasConCanciones}</p>
                    </div>
                    <div className="rounded-xl border border-slate-200 bg-slate-50 p-3">
                      <p className="text-[11px] uppercase tracking-wide text-slate-500">Categorias pendientes</p>
                      <p className="mt-1 text-xl font-semibold text-amber-700">{categoriasVacias}</p>
                    </div>
                  </div>
                </div>
              ) : null}
            </div>
            <div className="w-full print:hidden sm:hidden">
              <button
                type="button"
                onClick={() => setMobileActionsOpen(prev => !prev)}
                aria-expanded={mobileActionsOpen}
                aria-controls="repertorio-mobile-actions"
                className="inline-flex w-full items-center justify-center rounded-full border border-slate-300 bg-white px-4 py-2 text-sm font-semibold text-slate-700 transition hover:border-slate-400 hover:bg-slate-50"
              >
                {mobileActionsOpen ? "Ocultar acciones" : "Acciones del repertorio"}
              </button>
              {mobileActionsOpen ? (
                <div id="repertorio-mobile-actions" className="mt-2 grid grid-cols-1 gap-2 rounded-2xl border border-slate-200 bg-slate-50 p-2.5">
                  <Link
                    href="/canciones?select=1"
                    className="inline-flex w-full items-center justify-center rounded-full border border-slate-300 bg-white px-4 py-2 text-sm font-semibold text-slate-700 transition hover:border-slate-400 hover:bg-slate-50"
                    onClick={() => setMobileActionsOpen(false)}
                  >
                    Elegir canciones
                  </Link>
                  <Link
                    href="/repertorio/imprimir"
                    className={`inline-flex w-full items-center justify-center rounded-full border px-4 py-2 text-sm font-semibold transition ${
                      songItems.length === 0
                        ? "pointer-events-none border-slate-200 bg-slate-100 text-slate-400"
                        : "border-slate-300 bg-white text-slate-700 hover:border-slate-400 hover:bg-slate-50"
                    }`}
                    onClick={() => setMobileActionsOpen(false)}
                  >
                    Imprimir canciones
                  </Link>
                  <Button
                    size="sm"
                    variant="outline"
                    className="w-full"
                    onClick={handleClear}
                    disabled={songItems.length === 0}
                  >
                    Limpiar repertorio
                  </Button>
                </div>
              ) : null}
            </div>
            <div className="hidden w-full grid-cols-1 gap-2 print:hidden sm:flex sm:w-auto sm:flex-wrap sm:items-center">
              <Link
                href="/canciones?select=1"
                className="inline-flex w-full items-center justify-center rounded-full border border-slate-300 bg-white px-4 py-2 text-sm font-semibold text-slate-700 transition hover:border-slate-400 hover:bg-slate-50 sm:w-auto"
              >
                Elegir canciones
              </Link>
              <Link
                href="/repertorio/imprimir"
                className={`inline-flex w-full items-center justify-center rounded-full border px-4 py-2 text-sm font-semibold transition sm:w-auto ${
                  songItems.length === 0
                    ? "pointer-events-none border-slate-200 bg-slate-100 text-slate-400"
                    : "border-slate-300 bg-white text-slate-700 hover:border-slate-400 hover:bg-slate-50"
                }`}
              >
                Imprimir canciones
              </Link>
              <Button
                size="sm"
                variant="outline"
                className="w-full sm:w-auto"
                onClick={handleClear}
                disabled={songItems.length === 0}
              >
                Limpiar repertorio
              </Button>
            </div>
          </div>
        </div>

        <section className="rounded-3xl border border-slate-200 bg-white p-5 shadow-sm print:rounded-none print:border-0 print:p-0 print:shadow-none">
          <div className="mb-5 rounded-2xl border border-slate-200 bg-slate-50 p-4 print:hidden">
            <p className="text-xs uppercase tracking-[0.3em] text-slate-500">Bloques libres</p>
            <p className="mt-2 text-sm text-slate-600">
              Agrega canciones fuera del catálogo.
            </p>
            <div className="mt-3 flex flex-wrap items-center gap-2">
              <input
                type="text"
                value={customTitle}
                onChange={event => setCustomTitle(event.target.value)}
                placeholder="Titulo del bloque"
                className="h-10 min-w-[220px] flex-1 rounded-full border border-slate-300 bg-white px-4 text-sm text-slate-700 shadow-sm outline-none transition focus:border-slate-400"
              />
              <Button size="sm" onClick={handleAddCustomTitle} disabled={!customTitle.trim()}>
                {editingSlug ? "Guardar titulo" : "Agregar titulo"}
              </Button>
              {editingSlug ? (
                <Button size="sm" variant="ghost" onClick={handleCancelEdit}>
                  Cancelar
                </Button>
              ) : null}
            </div>
          </div>

          {customBlocks.length > 0 ? (
            <div className="mb-6 rounded-2xl border border-slate-200 bg-white p-4 print:hidden">
              <div className="mb-3 flex items-center justify-between">
                <h2 className="text-sm font-semibold uppercase tracking-wide text-slate-700">Bloques agregados</h2>
                <span className="rounded-full bg-slate-100 px-2 py-1 text-xs font-semibold text-slate-600">
                  {customBlocks.length}
                </span>
              </div>
              <div className="space-y-3">
                {customBlocks.map(item => (
                  <div key={`custom-${item.slug}`} className="rounded-xl border border-slate-200 bg-slate-50 p-3">
                    <p className="text-sm font-semibold text-slate-800">{item.titulo}</p>
                    <div className="mt-3 flex flex-wrap items-center gap-2">
                      <Link
                        href={`/canciones?select=1&block=${encodeURIComponent(item.slug)}&return=${encodeURIComponent("/repertorio")}`}
                        className="inline-flex h-9 items-center justify-center rounded-full border border-slate-300 bg-white px-3 text-xs font-semibold text-slate-700 transition hover:border-slate-400 hover:bg-slate-50"
                      >
                        Elegir cancion
                      </Link>
                      <Button size="sm" variant="outline" onClick={() => handleEditCustom(item)}>
                        Editar titulo
                      </Button>
                      <Button size="sm" variant="outline" onClick={() => handleRemove(item.slug, true)}>
                        Quitar
                      </Button>
                    </div>
                    {customSongs.filter(song => song.tipo === "custom_song" && song.parent_slug === item.slug).length > 0 ? (
                      <div className="mt-3 space-y-2">
                        {customSongs
                          .filter(song => song.tipo === "custom_song" && song.parent_slug === item.slug)
                          .map(song => (
                            <div key={song.slug} className="flex items-center justify-between rounded-lg border border-slate-200 bg-white px-3 py-2">
                              <p className="text-sm text-slate-700">{song.titulo}</p>
                              <Button size="sm" variant="outline" onClick={() => handleRemove(song.slug)}>
                                Quitar
                              </Button>
                            </div>
                          ))}
                      </div>
                    ) : null}
                  </div>
                ))}
              </div>
            </div>
          ) : null}

          {hasSongs ? (
            <div className="grid gap-4 lg:grid-cols-2 print:grid-cols-1">
              {grupos.map(grupo => (
                <div key={grupo.categoria} className="rounded-2xl border border-slate-200 bg-white p-4">
                  <div className="mb-3 flex items-center justify-between gap-2">
                    <h2 className="text-sm font-semibold uppercase tracking-wide text-slate-700">{grupo.categoria}</h2>
                    <span
                      className={`rounded-full px-2 py-1 text-xs font-semibold ${
                        grupo.canciones.length > 0 ? "bg-emerald-100 text-emerald-700" : "bg-slate-100 text-slate-500"
                      }`}
                    >
                      {grupo.canciones.length}
                    </span>
                  </div>
                  {grupo.canciones.length === 0 ? (
                    <p className="rounded-lg border border-dashed border-slate-200 bg-slate-50 px-3 py-3 text-xs text-slate-400">
                      Sin canciones.
                    </p>
                  ) : (
                    <div className="space-y-3">
                      {grupo.canciones.map(cancion => (
                        <div key={`${grupo.categoria}-${cancion.slug}`} className="rounded-xl border border-slate-200 bg-slate-50 p-4">
                          <Link
                            href={`/canciones/${cancion.slug}`}
                            className="text-sm font-semibold text-slate-800 underline-offset-4 hover:underline"
                          >
                            {cancion.titulo}
                          </Link>
                          <p className="mt-1 text-xs text-slate-500">{cancion.tiempo_liturgico || "Sin tiempo"}</p>
                          <div className="mt-3 flex items-center gap-2">
                            <Link
                              href={`/canciones/${cancion.slug}`}
                              className="text-xs font-semibold text-slate-600 underline-offset-4 hover:underline"
                            >
                              Ver cancion
                            </Link>
                            <Button size="sm" variant="outline" onClick={() => handleRemove(cancion.slug)}>
                              Quitar
                            </Button>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              ))}
            </div>
          ) : customBlocks.length === 0 && customSongs.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-slate-300 bg-slate-50 px-4 py-8 text-center">
              <p className="text-sm text-slate-700">
                Tu repertorio esta vacio. Ve a la lista de canciones y agrega las que quieras.
              </p>
              <Link
                href="/canciones?select=1"
                className="mt-4 inline-flex rounded-full border border-slate-300 bg-white px-4 py-2 text-sm font-semibold text-slate-700 transition hover:border-slate-400 hover:bg-slate-50"
              >
                Ir a canciones
              </Link>
            </div>
          ) : null}
        </section>
      </div>
    </main>
  );
}
