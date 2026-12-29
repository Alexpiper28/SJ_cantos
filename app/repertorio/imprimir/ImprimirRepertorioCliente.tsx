"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useEffect, useMemo, useState } from "react";
import { Button } from "@/components/ui/button";
import { normalizarTexto } from "@/lib/categorias";
import { parseLetra } from "@/lib/parseLetra";
import {
  getCategoriaAsignadaNormalizada,
  getRepertorio,
  isSongRepertorioItem,
  type RepertorioItem,
} from "@/lib/repertorio";

type CancionCompleta = {
  slug: string;
  titulo: string;
  autor: string | null;
  instrumento: string | null;
  tono_original: string | null;
  categoria: string | null;
  tiempo_liturgico: string | null;
  letra: string;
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

export default function ImprimirRepertorioCliente() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const cleanMode = searchParams.get("clean") === "1";
  const pdfMode = searchParams.get("pdf") === "1";
  const autoPrint = searchParams.get("autoprint") === "1";
  const pdfColumns = searchParams.get("cols") === "1" ? 1 : 2;
  const showChords = searchParams.get("acordes") !== "0";
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [downloading, setDownloading] = useState(false);
  const [songs, setSongs] = useState<CancionCompleta[]>([]);
  const [items, setItems] = useState<RepertorioItem[]>([]);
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
        (item): item is RepertorioItem & { tipo: "custom_song"; titulo: string; parent_slug: string; song_slug?: string } =>
          item.tipo === "custom_song"
      ),
    [items]
  );

  useEffect(() => {
    setItems(getRepertorio());
  }, []);

  useEffect(() => {
    async function fetchSongs() {
      if (songItems.length === 0 && customSongs.length === 0) {
        setSongs([]);
        setLoading(false);
        return;
      }

      const customSongSlugs = customSongs
        .map(item => item.song_slug)
        .filter((slug): slug is string => Boolean(slug));

      try {
        const res = await fetch("/api/repertorio-canciones", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ slugs: [...songItems.map(r => r.slug), ...customSongSlugs] }),
        });

        if (!res.ok) {
          throw new Error("Error al cargar canciones.");
        }

        const data = await res.json();
        const fetchedSongs: CancionCompleta[] = Array.isArray(data?.canciones) ? data.canciones : [];
        const order = new Map(songItems.map((item, idx) => [item.slug, idx]));
        fetchedSongs.sort((a, b) => (order.get(a.slug) ?? 9999) - (order.get(b.slug) ?? 9999));

        setSongs(fetchedSongs);
      } catch {
        setError("No se pudieron cargar las canciones del repertorio.");
      } finally {
        setLoading(false);
      }
    }

    fetchSongs();
  }, [songItems, customSongs]);

  const categoriaAsignadaPorSlug = useMemo(() => {
    const map = new Map<string, string | null>();
    for (const item of songItems) {
      map.set(item.slug, getCategoriaAsignadaNormalizada(item));
    }
    return map;
  }, [songItems]);

  const songsByCategory = useMemo(
    () =>
      CATEGORIAS_MISA.map(categoria => ({
        categoria,
        canciones: songs.filter(song => categoriaAsignadaPorSlug.get(song.slug) === normalizarTexto(categoria)),
      })),
    [songs, categoriaAsignadaPorSlug]
  );

  const songBySlug = useMemo(() => new Map(songs.map(song => [song.slug, song])), [songs]);
  const customSongsByBlock = useMemo(() => {
    const map = new Map<string, (typeof customSongs)[number][]>();
    for (const item of items) {
      if (item.tipo !== "custom_song") continue;
      const list = map.get(item.parent_slug) ?? [];
      list.push(item);
      map.set(item.parent_slug, list);
    }
    return map;
  }, [items]);
  let songNumber = 0;
  const nextSongNumber = () => {
    songNumber += 1;
    return songNumber;
  };

  async function handleDownloadPdf() {
    if (loading || (songs.length === 0 && customSongs.length === 0) || downloading) return;

    try {
      setDownloading(true);
      const res = await fetch("/api/repertorio-pdf", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ items, cols: pdfColumns, acordes: showChords }),
      });

      if (!res.ok) {
        const detail = await res.text();
        throw new Error(detail || "No se pudo generar el PDF.");
      }

      const blob = await res.blob();
      const url = window.URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      link.download = `repertorio-${new Date().toISOString().slice(0, 10)}.pdf`;
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.URL.revokeObjectURL(url);
    } catch (err) {
      const message = err instanceof Error ? err.message : "No se pudo descargar el PDF del repertorio.";
      setError(message);
    } finally {
      setDownloading(false);
    }
  }

  function handlePrintLikePdf() {
    if (cleanMode && pdfMode) {
      window.print();
      return;
    }

    const params = new URLSearchParams(searchParams.toString());
    params.set("clean", "1");
    params.set("pdf", "1");
    params.set("autoprint", "1");
    params.set("cols", String(pdfColumns));
    params.set("acordes", showChords ? "1" : "0");
    router.replace(`/repertorio/imprimir?${params.toString()}`);
  }

  function handleSetColumns(cols: 1 | 2) {
    const params = new URLSearchParams(searchParams.toString());
    params.set("cols", String(cols));
    router.replace(`/repertorio/imprimir?${params.toString()}`);
  }

  function handleSetAcordes(value: boolean) {
    const params = new URLSearchParams(searchParams.toString());
    params.set("acordes", value ? "1" : "0");
    router.replace(`/repertorio/imprimir?${params.toString()}`);
  }

  useEffect(() => {
    if (!autoPrint || loading) return;

    const restoreNormalView = () => {
      const params = new URLSearchParams(searchParams.toString());
      params.delete("clean");
      params.delete("pdf");
      params.delete("autoprint");
      const qs = params.toString();
      router.replace(qs ? `/repertorio/imprimir?${qs}` : "/repertorio/imprimir");
    };

    const onAfterPrint = () => {
      restoreNormalView();
    };

    window.addEventListener("afterprint", onAfterPrint);
    const timer = window.setTimeout(() => {
      window.print();
    }, 300);
    return () => {
      window.clearTimeout(timer);
      window.removeEventListener("afterprint", onAfterPrint);
    };
  }, [autoPrint, loading, router, searchParams]);

  return (
    <main
      className={`mx-auto bg-white print:max-w-none print:p-0 ${
        cleanMode ? "max-w-4xl p-0" : "max-w-4xl space-y-6 px-6 pb-6 pt-0"
      }`}
    >
      {cleanMode && pdfMode ? (
        <style jsx global>{`
          @page {
            size: A4;
            margin: 18px;
          }
          @media print {
            html,
            body,
            body > div,
            body > div > main {
              height: auto !important;
              min-height: 0 !important;
            }
            body > div {
              display: block !important;
            }
            body > div > header,
            body > div > footer {
              display: none !important;
            }
            main {
              margin: 0 !important;
              padding: 0 !important;
            }
          }
        `}</style>
      ) : null}

      {!cleanMode ? (
      <div className="fixed inset-x-0 top-[3.35rem] z-40 border-b border-slate-200/90 bg-white print:hidden sm:top-[4rem]">
        <div className="mx-auto flex w-full max-w-4xl items-center justify-between gap-2 px-4 pb-3 pt-6">
          <Link
            href="/repertorio"
            aria-label="Volver al repertorio"
            className="inline-flex h-10 w-10 items-center justify-center rounded-full border border-slate-300 bg-white text-slate-700 transition hover:border-slate-400 hover:bg-slate-50"
          >
            <svg xmlns="http://www.w3.org/2000/svg" width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
              <path d="m15 18-6-6 6-6" />
            </svg>
          </Link>
          <div className="flex shrink-0 items-center gap-2">
            <div className="inline-flex items-center rounded-full border border-slate-300 bg-white p-0.5">
              <button
                type="button"
                aria-label="Usar una columna"
                onClick={() => handleSetColumns(1)}
                className={`h-9 rounded-full px-2 text-xs font-semibold transition ${
                  pdfColumns === 1 ? "bg-slate-900 text-white" : "text-slate-600 hover:bg-slate-100"
                }`}
              >
                1 col
              </button>
              <button
                type="button"
                aria-label="Usar dos columnas"
                onClick={() => handleSetColumns(2)}
                className={`h-9 rounded-full px-2 text-xs font-semibold transition ${
                  pdfColumns === 2 ? "bg-slate-900 text-white" : "text-slate-600 hover:bg-slate-100"
                }`}
              >
                2 col
              </button>
            </div>
            <div className="inline-flex items-center rounded-full border border-slate-300 bg-white p-0.5">
              <button
                type="button"
                aria-label="Imprimir con acordes"
                onClick={() => handleSetAcordes(true)}
                className={`h-9 rounded-full px-2 text-xs font-semibold transition ${
                  showChords ? "bg-amber-500 text-white" : "text-slate-600 hover:bg-slate-100"
                }`}
              >
                Con
              </button>
              <button
                type="button"
                aria-label="Imprimir sin acordes"
                onClick={() => handleSetAcordes(false)}
                className={`h-9 rounded-full px-2 text-xs font-semibold transition ${
                  !showChords ? "bg-amber-500 text-white" : "text-slate-600 hover:bg-slate-100"
                }`}
              >
                Sin
              </button>
            </div>
            <Button
              size="sm"
              variant="outline"
              onClick={handlePrintLikePdf}
              disabled={loading || songs.length === 0}
              aria-label="Imprimir o guardar PDF"
              className="inline-flex h-10 w-10 items-center justify-center p-0"
            >
              <svg xmlns="http://www.w3.org/2000/svg" width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <path d="M6 9V2h12v7" />
                <path d="M6 18H4a2 2 0 0 1-2-2v-5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2h-2" />
                <path d="M6 14h12v8H6z" />
              </svg>
            </Button>
            <Button
              size="sm"
              variant="outline"
              onClick={handleDownloadPdf}
              disabled={loading || songs.length === 0 || downloading}
              aria-label="Descargar PDF"
              className="inline-flex h-10 w-10 items-center justify-center p-0"
            >
              <svg xmlns="http://www.w3.org/2000/svg" width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
                <path d="m7 10 5 5 5-5" />
                <path d="M12 15V3" />
              </svg>
            </Button>
          </div>
        </div>
      </div>
      ) : null}
      {!cleanMode ? <div className="h-16 print:hidden" /> : null}

      <header className={`space-y-3 border-b border-slate-200 pb-4 print:hidden ${cleanMode ? "hidden" : ""}`}>
        <p className="text-xs uppercase tracking-[0.3em] text-slate-500">Impresion completa</p>
        <h1 className="text-2xl font-semibold text-slate-900">
          Canciones del repertorio {showChords ? "con" : "sin"} acordes
        </h1>
        <p className="text-sm text-slate-600">
          Total: {songItems.length + customSongs.length} canciones seleccionadas
        </p>
      </header>

      {loading ? (
        <p className="text-sm text-slate-600">Cargando canciones del repertorio...</p>
      ) : error ? (
        <p className="text-sm text-red-600">{error}</p>
      ) : songs.length === 0 && customSongs.length === 0 ? (
        <p className="text-sm text-slate-600">No hay canciones en el repertorio para imprimir.</p>
      ) : (
        <section
          className={cleanMode ? "space-y-8 p-0 print:space-y-5" : "space-y-8 print:space-y-4"}
          style={
            cleanMode && pdfMode
              ? { columnCount: pdfColumns, columnGap: "2rem", columnFill: "auto" }
              : undefined
          }
        >
          {customBlocks.map(bloque => {
            const bloqueSongs = customSongsByBlock.get(bloque.slug) ?? [];
            if (bloqueSongs.length === 0) return null;
            return (
              <div
                key={`bloque-${bloque.slug}`}
                className="mb-6 space-y-4 print:space-y-3"
                style={cleanMode && pdfMode ? { breakInside: "auto", pageBreakInside: "auto" } : undefined}
              >
                <h2
                  className={`border-b border-slate-200 pb-2 font-semibold uppercase tracking-wide text-slate-800 ${
                    cleanMode ? "text-xl" : "text-sm"
                  }`}
                >
                  {bloque.titulo}
                </h2>
                {bloqueSongs.map(item => {
                  const songData = item.song_slug ? songBySlug.get(item.song_slug) : undefined;
                    if (!songData) {
                      const numero = nextSongNumber();
                      return (
                        <article
                          key={`bloque-${bloque.slug}-${item.slug}`}
                          className="mb-5 space-y-2 print:space-y-2 print:pb-3"
                        >
                          <h3 className="text-lg font-semibold text-slate-900">
                            {numero}. {item.titulo}
                          </h3>
                        </article>
                      );
                    }

                    const numero = nextSongNumber();
                    const bloques = parseLetra(songData.letra || "");
                    return (
                    <article
                      key={`bloque-${bloque.slug}-${item.slug}`}
                      className="mb-5 space-y-3 print:space-y-2 print:pb-3"
                      style={{ breakInside: "auto", pageBreakInside: "auto" }}
                    >
                      <header>
                        <h3 className="text-xl font-semibold text-slate-900">
                          {numero}. {songData.titulo}
                        </h3>
                      </header>
                      <div className="pl-4 font-mono text-[15px] print:pl-4">
                        {bloques.map((linea, i) => {
                          const tieneTexto = linea.some(b => b.texto && b.texto.trim() !== "");
                          const esLineaEnBlanco = linea.every(
                            b => !b.acorde && (b.texto ?? "").trim() === ""
                          );
                          if (!showChords && !tieneTexto) {
                            if (esLineaEnBlanco) {
                              return (
                                <div
                                  key={`empty-${songData.slug}-${i}`}
                                  aria-hidden="true"
                                  style={{ height: "1.1em" }}
                                />
                              );
                            }
                            return null;
                          }
                          return (
                            <div
                              key={`${songData.slug}-${i}`}
                              className="relative whitespace-pre-wrap break-words"
                              style={
                                showChords
                                  ? { lineHeight: "1.9em", paddingTop: "0.85em" }
                                  : { lineHeight: "1.2em", paddingTop: 0 }
                              }
                            >
                              {linea.map((b, j) => (
                                <span key={`${songData.slug}-${i}-${j}`} className="relative">
                                  {b.acorde && showChords && (
                                    <span
                                      className="absolute font-semibold text-sky-700"
                                      style={{
                                        top: "-1.45em",
                                        left: "50%",
                                        transform: "translateX(-50%)",
                                        fontSize: "0.74em",
                                        whiteSpace: "nowrap",
                                      }}
                                    >
                                      {b.acorde}
                                    </span>
                                  )}
                                  {b.texto}
                                </span>
                              ))}
                            </div>
                          );
                        })}
                      </div>
                    </article>
                  );
                })}
              </div>
            );
          })}

          {(cleanMode ? songsByCategory : songsByCategory).map(grupo => {
            if (grupo.canciones.length === 0) return null;

            return (
              <div
                key={grupo.categoria}
                className="mb-6 space-y-4 print:space-y-3"
                style={cleanMode && pdfMode ? { breakInside: "auto", pageBreakInside: "auto" } : undefined}
              >
                <h2
                  className={`border-b border-slate-200 pb-2 font-semibold uppercase tracking-wide text-slate-800 ${
                    cleanMode ? "text-xl" : "text-sm"
                  }`}
                >
                  {grupo.categoria}
                </h2>

                {grupo.canciones.map(cancion => {
                  const numero = nextSongNumber();
                  const bloques = parseLetra(cancion.letra || "");
                  return (
                    <article
                      key={cancion.slug}
                      className="mb-5 space-y-3 print:space-y-2 print:pb-3"
                      style={
                        cleanMode && pdfMode
                          ? { breakInside: "auto", pageBreakInside: "auto" }
                          : { breakInside: "auto", pageBreakInside: "auto" }
                      }
                    >
                      <header>
                        <h3 className="text-xl font-semibold text-slate-900">
                          {numero}. {cancion.titulo}
                        </h3>
                      </header>

                      <div className="pl-4 font-mono text-[15px] print:pl-4">
                        {bloques.map((linea, i) => {
                          const tieneTexto = linea.some(b => b.texto && b.texto.trim() !== "");
                          const esLineaEnBlanco = linea.every(
                            b => !b.acorde && (b.texto ?? "").trim() === ""
                          );
                          if (!showChords && !tieneTexto) {
                            if (esLineaEnBlanco) {
                              return (
                                <div
                                  key={`empty-${cancion.slug}-${i}`}
                                  aria-hidden="true"
                                  style={{ height: "1.1em" }}
                                />
                              );
                            }
                            return null;
                          }
                          return (
                            <div
                              key={`${cancion.slug}-${i}`}
                              className="relative whitespace-pre-wrap break-words"
                              style={
                                showChords
                                  ? { lineHeight: "1.9em", paddingTop: "0.85em" }
                                  : { lineHeight: "1.2em", paddingTop: 0 }
                              }
                            >
                              {linea.map((b, j) => (
                                <span key={`${cancion.slug}-${i}-${j}`} className="relative">
                                  {b.acorde && showChords && (
                                    <span
                                      className="absolute font-semibold text-sky-700"
                                      style={{
                                        top: "-1.45em",
                                        left: "50%",
                                        transform: "translateX(-50%)",
                                        fontSize: "0.74em",
                                        whiteSpace: "nowrap",
                                      }}
                                    >
                                      {b.acorde}
                                    </span>
                                  )}
                                  {b.texto}
                                </span>
                              ))}
                            </div>
                          );
                        })}
                      </div>
                    </article>
                  );
                })}
              </div>
            );
          })}
        </section>
      )}
    </main>
  );
}
