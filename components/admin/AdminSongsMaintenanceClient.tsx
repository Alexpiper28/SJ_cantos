"use client";

import * as React from "react";
import Link from "next/link";
import DeleteSongButton from "@/components/admin/DeleteSongButton";
import { normalizarTexto } from "@/lib/categorias";

type AdminSongItem = {
  titulo: string;
  slug: string;
  autor: string | null;
  categoria: string | null;
  tiempo_liturgico: string | null;
  creado_por: string | null;
  canEdit: boolean;
  editPath: string;
};

type Props = {
  songs: AdminSongItem[];
  canDelete: boolean;
};

export default function AdminSongsMaintenanceClient({ songs, canDelete }: Props) {
  const [query, setQuery] = React.useState("");
  const [placeholderText, setPlaceholderText] = React.useState("Buscar...");
  const normalizedQuery = normalizarTexto(query);

  const filteredSongs = React.useMemo(() => {
    if (!normalizedQuery) return songs;

    return songs.filter((song) => {
      const fields = [
        song.titulo,
        song.slug,
        song.autor ?? "",
        song.categoria ?? "",
        song.tiempo_liturgico ?? "",
      ].join(" ");
      return normalizarTexto(fields).includes(normalizedQuery);
    });
  }, [normalizedQuery, songs]);

  const hasQuery = query.trim().length > 0;

  React.useEffect(() => {
    const updatePlaceholder = () => {
      if (typeof window === "undefined") return;
      const isDesktop = window.matchMedia("(min-width: 640px)").matches;
      setPlaceholderText(isDesktop ? "Buscar por titulo, autor o slug" : "Buscar");
    };

    updatePlaceholder();
    window.addEventListener("resize", updatePlaceholder);
    return () => window.removeEventListener("resize", updatePlaceholder);
  }, []);

  return (
    <>
      <div className="mb-5 rounded-2xl border border-slate-200 bg-slate-50 p-3 sm:p-4">
        <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
          <div className="relative flex-1">
            <input
              type="text"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder={placeholderText}
              className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2.5 text-sm outline-none ring-blue-300 focus:ring sm:px-4 sm:py-3"
            />
            <div className="absolute right-2 top-1/2 flex -translate-y-1/2 items-center gap-2">
              <span className="pointer-events-none text-xs text-slate-400">
                {filteredSongs.length} / {songs.length}
              </span>
              {hasQuery ? (
                <button
                  type="button"
                  onClick={() => setQuery("")}
                  className="inline-flex h-6 w-6 items-center justify-center rounded-full border border-slate-300 bg-white text-xs font-semibold text-slate-500 transition hover:bg-slate-100"
                  aria-label="Limpiar busqueda"
                >
                  &times;
                </button>
              ) : null}
            </div>
          </div>
        </div>
        {hasQuery ? (
          <div className="mt-2 text-xs text-slate-500">
            Buscando: <span className="font-semibold text-slate-700">"{query.trim()}"</span>
          </div>
        ) : null}
      </div>

      {filteredSongs.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-slate-300 bg-slate-50 px-4 py-10 text-center text-sm text-slate-500">
          {hasQuery ? "No se encontraron coincidencias." : "No se encontraron canciones para mostrar."}
        </div>
      ) : (
        <div className="overflow-hidden rounded-2xl border border-slate-200 shadow-sm">
          <div className="divide-y divide-slate-100">
            <div className="hidden md:grid md:grid-cols-[1fr_180px_90px] gap-2 bg-gradient-to-r from-slate-800 to-slate-900 px-4 py-3 text-[11px] font-semibold uppercase tracking-[0.22em] text-white">
              <span>Canci&oacute;n</span>
              <span className="text-center">Contexto</span>
              <span className="text-right">Acciones</span>
            </div>
            {filteredSongs.map((song) => (
              <article key={song.slug} className="grid grid-cols-1 gap-3 bg-white px-4 py-3 hover:bg-slate-50 transition md:grid-cols-[1fr_180px_90px] md:gap-2 md:items-center">
                <div className="md:hidden">
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-semibold text-slate-900">{song.titulo}</p>
                      <p className="truncate text-xs text-slate-400">{song.slug}</p>
                    </div>
                    <div className="flex items-center gap-1 shrink-0">
                      <Link
                        href={"/canciones/" + song.slug}
                        className="inline-flex items-center justify-center w-8 h-8 rounded-lg border border-slate-200 bg-white text-slate-500 transition hover:bg-slate-100"
                        title="Ver"
                      >
                        <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" />
                        </svg>
                      </Link>
                      {song.canEdit ? (
                        <Link
                          href={song.editPath}
                          className="inline-flex items-center justify-center w-8 h-8 rounded-lg bg-blue-700 text-white transition hover:bg-blue-800"
                          title="Editar"
                        >
                          <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" />
                          </svg>
                        </Link>
                      ) : null}
                      {canDelete ? (
                        <DeleteSongButton action="/api/admin/canciones/eliminar" slug={song.slug} compact />
                      ) : null}
                    </div>
                  </div>
                  <div className="flex flex-wrap gap-1.5 mt-2">
                    <span className="rounded-full bg-blue-100 px-2.5 py-0.5 text-[10px] font-medium text-blue-700">
                      {song.categoria || "Sin cat."}
                    </span>
                    <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-[10px] font-medium text-slate-500">
                      {song.tiempo_liturgico || "Sin tiempo"}
                    </span>
                    {song.creado_por ? (
                      <span className="rounded-full bg-purple-100 px-2.5 py-0.5 text-[10px] font-medium text-purple-700">
                        por: {song.creado_por}
                      </span>
                    ) : null}
                  </div>
                </div>

                <div className="hidden md:block min-w-0">
                  <p className="truncate text-sm font-semibold text-slate-900">{song.titulo}</p>
                  <p className="truncate text-xs text-slate-400">{song.slug}</p>
                </div>
                <div className="hidden md:flex flex-col gap-1 items-center">
                  <span className="rounded-full bg-blue-100 px-2 py-0.5 text-[10px] font-medium text-blue-700">
                    {song.categoria || "Sin cat."}
                  </span>
                  <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[10px] font-medium text-slate-500">
                    {song.tiempo_liturgico || "Sin tiempo"}
                  </span>
                </div>
                <div className="hidden md:flex items-center justify-end gap-1">
                  <Link
                    href={"/canciones/" + song.slug}
                    className="inline-flex items-center justify-center w-7 h-7 rounded-lg border border-slate-200 bg-white text-slate-500 transition hover:bg-slate-100"
                    title="Ver"
                  >
                    <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" />
                    </svg>
                  </Link>
                  {song.canEdit ? (
                    <Link
                      href={song.editPath}
                      className="inline-flex items-center justify-center w-7 h-7 rounded-lg bg-blue-700 text-white transition hover:bg-blue-800"
                      title="Editar"
                    >
                      <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" />
                      </svg>
                    </Link>
                  ) : null}
                  {canDelete ? (
                    <DeleteSongButton action="/api/admin/canciones/eliminar" slug={song.slug} compact />
                  ) : null}
                </div>
              </article>
            ))}
          </div>
        </div>
      )}
    </>
  );
}
