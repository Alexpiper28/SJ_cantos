"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { parseLetra } from "@/lib/parseLetra";
import { transponerAcorde, transponerLetra } from "@/lib/transponer";

type Cancion = {
  titulo: string;
  autor?: string | null;
  instrumento?: string | null;
  letra: string;
  tono_original?: string | null;
  audio_url?: string | null;
  letra_tiempos?: string | null;
};

function formatoTonoBoton(tono: string): string {
  const equivalentesBemol: Record<string, string> = {
    "C#": "C#/Db",
    "D#": "D#/Eb",
    "G#": "G#/Ab",
    "A#": "A#/Bb",
  };

  return equivalentesBemol[tono] || tono;
}

export default function CancionCliente({
  cancion,
}: {
  cancion: Cancion;
}) {
  const [semitonos, setSemitonos] = useState(0);
  const [fontSize, setFontSize] = useState(16);
  const scrollAccum = useRef(0);
  const scrollRatioRef = useRef(0);
  const letraRef = useRef<HTMLDivElement | null>(null);
  const [scrollSpeed, setScrollSpeed] = useState(0.3);
  const [mostrarAcordes, setMostrarAcordes] = useState(true);
  const [autoScroll, setAutoScroll] = useState(false);
  const [followLyrics, setFollowLyrics] = useState(false);
  const [currentLine, setCurrentLine] = useState<number | null>(null);
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const [mobilePanel, setMobilePanel] = useState<"letra" | "tono" | null>(null);
  const [controlsOpen, setControlsOpen] = useState(true);
  const [isMobile, setIsMobile] = useState(false);
  const [isTiny, setIsTiny] = useState(false);
  const hideControls = isMobile && !controlsOpen;
  const iconMaskStyle = (url: string): React.CSSProperties => ({
    width: "12px",
    height: "12px",
    display: "inline-block",
    flexShrink: 0,
    backgroundColor: "currentColor",
    WebkitMaskImage: `url(${url})`,
    maskImage: `url(${url})`,
    WebkitMaskRepeat: "no-repeat",
    maskRepeat: "no-repeat",
    WebkitMaskPosition: "center",
    maskPosition: "center",
    WebkitMaskSize: "contain",
    maskSize: "contain",
    opacity: 0.95,
  });
  const tabs = [
    { key: "letra", label: "Letra" },
    { key: "tono", label: "Tono" },
  ] as const;
  type TabKey = (typeof tabs)[number]["key"];

  const audioSrc = useMemo(() => {
    if (!cancion.audio_url) return null;
    const match = cancion.audio_url.match(/drive\.google\.com\/uc\?export=download&id=([^&]+)/i);
    if (match && match[1]) {
      return `/api/audio?id=${match[1]}`;
    }
    return cancion.audio_url;
  }, [cancion.audio_url]);

  const exportarPdf = () => {
    const tituloOriginal = document.title;
    document.title = `${cancion.titulo || "cancion"}`;

    const restaurarTitulo = () => {
      document.title = tituloOriginal;
      window.removeEventListener("afterprint", restaurarTitulo);
    };
    window.addEventListener("afterprint", restaurarTitulo);

    window.setTimeout(() => {
      window.print();
      window.setTimeout(restaurarTitulo, 1000);
    }, 50);
  };

  const letraTranspuesta = transponerLetra(cancion.letra, semitonos);
  const tonoBase = String(cancion.tono_original || "").trim();
  const tonoActual = tonoBase ? transponerAcorde(tonoBase, semitonos) : "";
  const bloques = parseLetra(letraTranspuesta);
  const totalLineas = bloques.length;

  const tiemposLineas = useMemo(() => {
    if (!cancion.letra_tiempos) return null;
    try {
      const parsed = JSON.parse(cancion.letra_tiempos);
      if (!Array.isArray(parsed)) return null;
      return Array.from({ length: totalLineas }, (_, idx) => {
        const value = parsed[idx];
        if (Array.isArray(value)) {
          return value.filter((v: unknown) => typeof v === "number") as number[];
        }
        if (typeof value === "number") {
          return [value] as number[];
        }
        return [] as number[];
      }) as number[][];
    } catch {
      return null;
    }
  }, [cancion.letra_tiempos, totalLineas]);

  const canFollow = Boolean(audioSrc && tiemposLineas);

  const guardarScrollRatio = () => {
    if (!letraRef.current) return;
    const el = letraRef.current;
    scrollRatioRef.current = el.scrollTop / (el.scrollHeight - el.clientHeight || 1);
  };

  useEffect(() => {
    if (!autoScroll || !letraRef.current) return;

    let animationId: number;

    const scroll = () => {
      scrollAccum.current += scrollSpeed;

      if (scrollAccum.current >= 1) {
        const move = Math.floor(scrollAccum.current);
        letraRef.current!.scrollTop += move;
        scrollAccum.current -= move;
      }

      animationId = requestAnimationFrame(scroll);
    };

    animationId = requestAnimationFrame(scroll);
    return () => cancelAnimationFrame(animationId);
  }, [autoScroll, scrollSpeed]);

  useEffect(() => {
    if (!autoScroll || !letraRef.current) return;

    const el = letraRef.current;
    const maxScroll = el.scrollHeight - el.clientHeight;
    el.scrollTop = maxScroll * scrollRatioRef.current;
  }, [autoScroll, fontSize]);

  useEffect(() => {
    if (!followLyrics || !audioRef.current || !tiemposLineas) return;

    const audio = audioRef.current;
    const onTime = () => {
      const t = audio.currentTime;
      let bestLine = -1;
      let bestTime = -1;
      for (let i = 0; i < tiemposLineas.length; i += 1) {
        const list = tiemposLineas[i];
        for (let j = 0; j < list.length; j += 1) {
          const ts = list[j];
          if (ts <= t && ts >= bestTime) {
            bestTime = ts;
            bestLine = i;
          }
        }
      }
      if (bestLine !== -1 && bestLine !== currentLine) {
        setCurrentLine(bestLine);
      }
    };

    audio.addEventListener("timeupdate", onTime);
    return () => audio.removeEventListener("timeupdate", onTime);
  }, [followLyrics, tiemposLineas, currentLine]);

  useEffect(() => {
    if (!followLyrics || currentLine === null) return;
    const lineEl = document.getElementById(`linea-${currentLine}`);
    lineEl?.scrollIntoView({ block: "center", behavior: "smooth" });
  }, [followLyrics, currentLine]);

  useEffect(() => {
    const updateIsMobile = () => {
      if (typeof window === "undefined") return;
      setIsMobile(window.matchMedia("(max-width: 639px)").matches);
      setIsTiny(window.matchMedia("(max-width: 360px)").matches);
    };

    updateIsMobile();
    window.addEventListener("resize", updateIsMobile);
    return () => window.removeEventListener("resize", updateIsMobile);
  }, []);

  return (
    <main className="max-w-3xl mx-auto p-6 space-y-6 print:max-w-none print:p-4">
      <header className="space-y-0">
        <h1 className="text-xl sm:text-3xl font-bold leading-snug sm:leading-normal">{cancion.titulo}</h1>
        <div className="flex items-center justify-between gap-2">
          <p className="text-sm sm:text-lg font-semibold text-emerald-700 leading-tight sm:leading-normal">
            {cancion.autor || "Autor desconocido"}
          </p>
          <button
            type="button"
            onClick={exportarPdf}
            className="inline-flex items-center justify-center rounded-full border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-600 transition hover:bg-slate-100 print:hidden"
            title={mostrarAcordes ? "Exportar PDF con acordes" : "Exportar PDF sin acordes"}
            aria-label={mostrarAcordes ? "Exportar PDF con acordes" : "Exportar PDF sin acordes"}
          >
            <svg className="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 3v12m0 0l4-4m-4 4l-4-4M4 19h16" />
            </svg>
          </button>
        </div>
        <p className="text-xs sm:text-sm text-gray-500 leading-none">{cancion.instrumento || "Guitarra"}</p>
      </header>

      {audioSrc ? (
        <section className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm print:hidden">
          <p className="text-xs uppercase tracking-[0.3em] text-slate-500">Audio</p>
          <div className="mt-3">
            <audio ref={audioRef} controls preload="metadata" className="w-full">
              <source src={audioSrc} />
              Tu navegador no soporta audio.
            </audio>
          </div>
        </section>
      ) : null}

      <section
        className="print:hidden"
        style={{
          background: hideControls ? "transparent" : "#ffffff",
          borderRadius: "14px",
          padding: hideControls ? "0" : "10px 12px",
          border: hideControls ? "none" : "1px solid #f0ede8",
          boxShadow: hideControls ? "none" : "0 2px 12px rgba(0,0,0,0.06), 0 1px 3px rgba(0,0,0,0.04)",
          position: "sticky",
          top: "72px",
          zIndex: 40,
          fontFamily: "'Inter', sans-serif",
        }}
      >
        {/* ── Fila de tabs ── */}
        <div style={{ display: isMobile && !controlsOpen ? "none" : "block" }}>
        <div
          style={{
            display: "flex",
            gap: "6px",
            flexWrap: "nowrap",
            alignItems: "stretch",
          }}
        >
          <button
            type="button"
            onClick={() => setControlsOpen((v) => !v)}
            style={{
              display: isMobile ? "inline-flex" : "none",
              flex: "0 0 auto",
              width: "32px",
              minWidth: "32px",
              padding: "8px 8px",
              borderRadius: "10px",
              border: "1.5px dashed #d9d2c9",
              background: "#fff7ed",
              color: "#a16207",
              alignItems: "center",
              justifyContent: "center",
            }}
            aria-label={controlsOpen ? "Ocultar opciones" : "Mostrar opciones"}
            title={controlsOpen ? "Ocultar opciones" : "Mostrar opciones"}
          >
            <svg
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              style={{
                width: "14px",
                height: "14px",
                transform: controlsOpen ? "rotate(180deg)" : "rotate(0deg)",
                transition: "transform 200ms ease",
              }}
            >
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 9l6 6 6-6" />
            </svg>
          </button>
          {tabs.map(({ key, label }) => {
            const active = mobilePanel === key;
            return (
              <button
                key={key}
                type="button"
                onClick={() =>
                  setMobilePanel((prev) => (prev === key ? null : (key as TabKey)))
                }
                style={{
                  flex: "1 1 0",
                  minWidth: 0,
                  padding: isMobile ? "8px 4px" : "8px 6px",
                  borderRadius: "10px",
                  fontFamily: "var(--font-outfit), sans-serif",
                  fontSize: "9px",
                  fontWeight: 600,
                  letterSpacing: "0.1em",
                  textTransform: "uppercase",
                  cursor: "pointer",
                  border: active ? "1.5px solid #f97316" : "1.5px solid #e8e3dc",
                  background: active ? "#f97316" : "#fafaf9",
                  color: active ? "#ffffff" : "#9e9488",
                  boxShadow: active ? "0 4px 14px rgba(249,115,22,0.38)" : "none",
                  transform: active ? "translateY(-1px)" : "none",
                  transition: "all 0.2s cubic-bezier(.4,0,.2,1)",
                }}
              >
                <span style={{ display: "inline-flex", alignItems: "center", gap: "4px", justifyContent: "center" }}>
                  {key === "letra" ? (
                    <span aria-hidden="true" style={iconMaskStyle("/iconos/tamano.svg")} />
                  ) : (
                    <span aria-hidden="true" style={iconMaskStyle("/iconos/tono.svg")} />
                  )}
                  {!isTiny ? label : null}
                </span>
              </button>
            );
          })}
  
          {/* Auto */}
          <button
            type="button"
            onClick={() => setAutoScroll((v) => !v)}
            style={{
              flex: "1 1 0",
              minWidth: 0,
              padding: isMobile ? "8px 4px" : "8px 6px",
              borderRadius: "10px",
              fontFamily: "var(--font-outfit), sans-serif",
              fontSize: "9px",
              fontWeight: 600,
              letterSpacing: "0.1em",
              textTransform: "uppercase",
              cursor: "pointer",
              border: autoScroll ? "1.5px solid #f97316" : "1.5px solid #e8e3dc",
              background: autoScroll ? "#f97316" : "#fafaf9",
              color: autoScroll ? "#ffffff" : "#9e9488",
              boxShadow: autoScroll ? "0 4px 14px rgba(249,115,22,0.38)" : "none",
              transform: autoScroll ? "translateY(-1px)" : "none",
              transition: "all 0.2s cubic-bezier(.4,0,.2,1)",
            }}
          >
            <span style={{ display: "inline-flex", alignItems: "center", gap: "4px", justifyContent: "center" }}>
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" style={{ width: "12px", height: "12px" }}>
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 3v3m0 12v3m9-9h-3M6 12H3m12.364-6.364-2.121 2.121M8.757 15.243l-2.121 2.121m0-9.9 2.121 2.121m6.486 6.486 2.121 2.121" />
              </svg>
              {!isTiny ? "Auto" : null}
            </span>
          </button>

          {/* Seguir letra */}
          {canFollow ? (
            <button
              type="button"
              onClick={() => {
                setAutoScroll(false);
                setFollowLyrics((v) => !v);
              }}
              style={{
                flex: "1 1 0",
                minWidth: 0,
                padding: isMobile ? "8px 4px" : "8px 6px",
                borderRadius: "10px",
                fontFamily: "var(--font-outfit), sans-serif",
                fontSize: "9px",
                fontWeight: 600,
                letterSpacing: "0.1em",
                textTransform: "uppercase",
                cursor: "pointer",
                border: followLyrics ? "1.5px solid #16a34a" : "1.5px solid #e8e3dc",
                background: followLyrics ? "#16a34a" : "#fafaf9",
                color: followLyrics ? "#ffffff" : "#9e9488",
                boxShadow: followLyrics ? "0 4px 14px rgba(22,163,74,0.35)" : "none",
                transform: followLyrics ? "translateY(-1px)" : "none",
                transition: "all 0.2s cubic-bezier(.4,0,.2,1)",
              }}
            >
              <span style={{ display: "inline-flex", alignItems: "center", gap: "4px", justifyContent: "center" }}>
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" style={{ width: "12px", height: "12px" }}>
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 7v10l8-5-8-5z" />
                </svg>
                {!isTiny ? "Seguir" : null}
              </span>
            </button>
          ) : null}

          {/* Acordes */}
          <button
            type="button"
            onClick={() => setMostrarAcordes((v) => !v)}
            style={{
              flex: "1 1 0",
              minWidth: 0,
              padding: isMobile ? "8px 4px" : "8px 6px",
              borderRadius: "10px",
              fontFamily: "var(--font-outfit), sans-serif",
              fontSize: "9px",
              fontWeight: 600,
              letterSpacing: "0.1em",
              textTransform: "uppercase",
              cursor: "pointer",
              border: mostrarAcordes ? "1.5px solid #1c1a18" : "1.5px solid #e8e3dc",
              background: mostrarAcordes ? "#1c1a18" : "#fafaf9",
              color: mostrarAcordes ? "#ffffff" : "#9e9488",
              boxShadow: mostrarAcordes ? "0 4px 14px rgba(28,26,24,0.25)" : "none",
              transform: mostrarAcordes ? "translateY(-1px)" : "none",
              transition: "all 0.2s cubic-bezier(.4,0,.2,1)",
            }}
          >
            <span style={{ display: "inline-flex", alignItems: "center", gap: "4px", justifyContent: "center" }}>
              <span aria-hidden="true" style={iconMaskStyle("/iconos/notaMusical.svg")} />
              {!isTiny ? "Acordes" : null}
            </span>
          </button>
        </div>
        </div>
        <button
          type="button"
          onClick={() => setControlsOpen((v) => !v)}
          style={{
            display: isMobile && !controlsOpen ? "inline-flex" : "none",
            position: "fixed",
            right: "14px",
            bottom: "18px",
            zIndex: 60,
            padding: "10px 10px",
            borderRadius: "999px",
            border: "1.5px solid #7c2d12",
            background: "linear-gradient(135deg, #f97316 0%, #c2410c 100%)",
            color: "#ffffff",
            alignItems: "center",
            justifyContent: "center",
            boxShadow: "0 10px 24px rgba(0,0,0,0.18)",
          }}
          aria-label="Mostrar opciones"
          title="Mostrar opciones"
        >
          <svg
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            style={{ width: "16px", height: "16px" }}
          >
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 9l6 6 6-6" />
          </svg>
        </button>
  
        {/* ── Slider velocidad ── */}
        {autoScroll && (
          <div
            style={{
              display: "flex",
              alignItems: "center",
              gap: "8px",
              marginTop: "8px",
              background: "#fdf8f4",
              border: "1.5px solid #fde8d5",
              borderRadius: "10px",
              padding: "6px 10px",
            }}
          >
            <span
              style={{
                fontFamily: "var(--font-outfit), sans-serif",
                fontSize: "9px",
                fontWeight: 700,
                letterSpacing: "0.14em",
                color: "#c97a3a",
                textTransform: "uppercase",
              }}
            >
              Vel.
            </span>
            <input
              type="range"
              min="0.1"
              max="3"
              step="0.1"
              value={scrollSpeed}
              onChange={(e) => setScrollSpeed(Number(e.target.value))}
              style={{ flex: 1, accentColor: "#f97316" }}
            />
            <span
              style={{
                fontFamily: "var(--font-outfit), sans-serif",
                fontSize: "11px",
                fontWeight: 700,
                color: "#f97316",
                minWidth: "24px",
                textAlign: "right",
              }}
            >
              {scrollSpeed.toFixed(1)}
            </span>
          </div>
        )}
  
        {/* ── Paneles ── */}
        <div
          style={{
            marginTop: (mobilePanel === "letra" || mobilePanel === "tono") ? "10px" : "0",
            display: "flex",
            flexDirection: "column",
            gap: "8px",
          }}
        >
          {/* Panel Letra */}
          <div
            style={{
              maxHeight: mobilePanel === "letra" ? "120px" : "0px",
              opacity: mobilePanel === "letra" ? 1 : 0,
              transform: mobilePanel === "letra" ? "translateY(0)" : "translateY(-6px)",
              overflow: "hidden",
              transition: "all 220ms cubic-bezier(.4,0,.2,1)",
            }}
          >
            <div
              style={{
                display: "flex",
                flexWrap: "wrap",
                alignItems: "center",
                justifyContent: "center",
                gap: "6px",
                background: "#fdf8f4",
                border: "1.5px solid #fde8d5",
                borderRadius: "11px",
                padding: "8px 10px",
              }}
            >
              <span
                style={{
                  fontFamily: "var(--font-outfit), sans-serif",
                  fontSize: "9px",
                  fontWeight: 700,
                  letterSpacing: "0.16em",
                  textTransform: "uppercase",
                  color: "#c97a3a",
                  marginRight: "4px",
                }}
              >
                Letra
              </span>
  
              <Button
                size="sm"
                variant="outline"
              onClick={() => { guardarScrollRatio(); setFontSize((f) => Math.max(f - 2, 8)); }}
                style={{
                  fontFamily: "var(--font-outfit), sans-serif",
                  fontWeight: 600,
                  border: "1.5px solid #e8e3dc",
                  background: "#fff",
                  color: "#3d3730",
                }}
              >
                A−
              </Button>
  
              <Button
                size="sm"
                onClick={() => { guardarScrollRatio(); setFontSize(16); }}
                title={fontSize === 16 ? "Tamaño" : "Restaurar"}
                style={{
                  background: "#f97316",
                  border: "1.5px solid #f97316",
                  color: "#fff",
                  boxShadow: "0 3px 10px rgba(249,115,22,0.3)",
                  minWidth: "38px",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                }}
              >
                {fontSize === 16 ? (
                  <svg className="h-3.5 w-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 7h16M7 7l4-4m-4 4l4 4M20 17H8m3 0l-4-4m4 4l-4 4" />
                  </svg>
                ) : (
                  <svg className="h-3.5 w-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 12a8 8 0 108-8M4 4v4h4" />
                  </svg>
                )}
              </Button>
  
              <Button
                size="sm"
                variant="outline"
                onClick={() => { guardarScrollRatio(); setFontSize((f) => Math.min(f + 2, 28)); }}
                style={{
                  fontFamily: "var(--font-outfit), sans-serif",
                  fontWeight: 600,
                  border: "1.5px solid #e8e3dc",
                  background: "#fff",
                  color: "#3d3730",
                }}
              >
                A+
              </Button>
  
              <span
                style={{
                  fontFamily: "var(--font-outfit), sans-serif",
                  fontSize: "9px",
                  fontWeight: 600,
                  color: "#c97a3a",
                  minWidth: "30px",
                  textAlign: "center",
                }}
              >
                {fontSize}px
              </span>
            </div>
          </div>
  
          {/* Panel Tono */}
          <div
            style={{
              maxHeight: mobilePanel === "tono" ? "120px" : "0px",
              opacity: mobilePanel === "tono" ? 1 : 0,
              transform: mobilePanel === "tono" ? "translateY(0)" : "translateY(-6px)",
              overflow: "hidden",
              transition: "all 220ms cubic-bezier(.4,0,.2,1)",
            }}
          >
            <div
              style={{
                display: "flex",
                flexWrap: "wrap",
                alignItems: "center",
                justifyContent: "center",
                gap: "6px",
                background: "#fdf8f4",
                border: "1.5px solid #fde8d5",
                borderRadius: "11px",
                padding: "8px 10px",
              }}
            >
              <span
                style={{
                  fontFamily: "var(--font-outfit), sans-serif",
                  fontSize: "9px",
                  fontWeight: 700,
                  letterSpacing: "0.16em",
                  textTransform: "uppercase",
                  color: "#c97a3a",
                  marginRight: "4px",
                }}
              >
                Tono
              </span>
  
              {[
                { label: "−1",  action: () => setSemitonos((s) => s - 2) },
                { label: "−½",  action: () => setSemitonos((s) => s - 1) },
              ].map(({ label, action }) => (
                <Button
                  key={label}
                  size="sm"
                  variant="outline"
                  onClick={action}
                  style={{
                    fontFamily: "var(--font-outfit), sans-serif",
                    fontWeight: 600,
                    border: "1.5px solid #e8e3dc",
                    background: "#fff",
                    color: "#3d3730",
                  }}
                >
                  {label}
                </Button>
              ))}
  
              <Button
                size="sm"
                onClick={() => setSemitonos(0)}
                style={{
                  background: "#f97316",
                  border: "1.5px solid #f97316",
                  color: "#fff",
                  boxShadow: "0 3px 10px rgba(249,115,22,0.3)",
                  minWidth: "58px",
                  fontFamily: "var(--font-outfit), sans-serif",
                  fontWeight: 700,
                }}
              >
                {tonoActual ? formatoTonoBoton(tonoActual) : "Tono"}
              </Button>
  
              {[
                { label: "+½", action: () => setSemitonos((s) => s + 1) },
                { label: "+1", action: () => setSemitonos((s) => s + 2) },
              ].map(({ label, action }) => (
                <Button
                  key={label}
                  size="sm"
                  variant="outline"
                  onClick={action}
                  style={{
                    fontFamily: "var(--font-outfit), sans-serif",
                    fontWeight: 600,
                    border: "1.5px solid #e8e3dc",
                    background: "#fff",
                    color: "#3d3730",
                  }}
                >
                  {label}
                </Button>
              ))}
            </div>
          </div>
        </div>
      </section>

      <div
        ref={letraRef}
        className="bg-white pt-6 pr-6 pb-6 pl-10 rounded-xl shadow-sm font-mono overflow-y-auto max-h-[80vh] print:max-h-none print:overflow-visible print:rounded-none print:shadow-none print:pt-0 print:pr-0 print:pb-0 print:pl-4"
        style={{ fontSize: `${fontSize}px` }}
      >
        {bloques.map((linea, i) => {
          const tieneTexto = linea.some(b => b.texto && b.texto.trim() !== "");
          const esLineaEnBlanco = linea.every(
            b => !b.acorde && (b.texto ?? "").trim() === ""
          );
          if (!mostrarAcordes && !tieneTexto) {
            if (esLineaEnBlanco) {
              return (
                <div
                  key={`empty-${i}`}
                  aria-hidden="true"
                  style={{ height: `${fontSize * 1.1}px` }}
                />
              );
            }
            return null;
          }
          return (
            <div
              key={i}
              id={`linea-${i}`}
              className="relative whitespace-pre-wrap break-words"
              style={{
                lineHeight: `${fontSize * (mostrarAcordes ? 1.8 : 1.4)}px`,
                paddingTop: mostrarAcordes ? "0.9em" : "0.2em",
                background: followLyrics && currentLine === i ? "rgba(34,197,94,0.12)" : "transparent",
                borderRadius: "8px",
              }}
            >
              {linea.map((b, j) => (
                <span key={j} className="relative">
                  {b.acorde && mostrarAcordes && (
                    <span
                      className="absolute text-orange-500 font-semibold"
                      style={{
                        top: "-1.6em",
                        left: "50%",
                        transform: "translateX(-50%)",
                        fontSize: "0.75em",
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
    </main>
  );
}



