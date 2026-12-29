"use client";

import { useMemo, useRef, useState } from "react";
import { parseLetra } from "@/lib/parseLetra";
import { Button } from "@/components/ui/button";

type Props = {
  letra: string;
  audioUrl?: string | null;
  defaultTimings?: string | null;
};

type LineTimings = number[];

function safeParseTimings(raw: string | null | undefined, lineCount: number) {
  if (!raw) return Array.from({ length: lineCount }, () => [] as LineTimings);
  try {
    const parsed = JSON.parse(raw);
    if (Array.isArray(parsed)) {
      return Array.from({ length: lineCount }, (_, idx) => {
        const value = parsed[idx];
        if (Array.isArray(value)) {
          return value.filter((v) => typeof v === "number") as LineTimings;
        }
        if (typeof value === "number") {
          return [value] as LineTimings;
        }
        return [] as LineTimings;
      });
    }
  } catch {
    // ignore
  }
  return Array.from({ length: lineCount }, () => [] as LineTimings);
}

export default function LyricSyncEditor({ letra, audioUrl, defaultTimings }: Props) {
  const lineas = useMemo(() => parseLetra(letra), [letra]);
  const lineTexts = useMemo(
    () =>
      lineas.map((linea) =>
        linea
          .map((b) => b.texto)
          .join("")
          .trim()
      ),
    [lineas]
  );
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const [activeIndex, setActiveIndex] = useState(0);
  const [skipEmpty, setSkipEmpty] = useState(true);
  const [timings, setTimings] = useState<LineTimings[]>(() =>
    safeParseTimings(defaultTimings, lineTexts.length)
  );

  const handleMark = (index: number) => {
    const current = audioRef.current?.currentTime ?? 0;
    setTimings((prev) => {
      const next = [...prev];
      const list = [...(next[index] ?? [])];
      list.push(Number(current.toFixed(2)));
      next[index] = list;
      return next;
    });
  };

  const handleClear = (index: number) => {
    setTimings((prev) => {
      const next = [...prev];
      next[index] = [];
      return next;
    });
  };

  const handleUndo = (index: number) => {
    setTimings((prev) => {
      const next = [...prev];
      const list = [...(next[index] ?? [])];
      list.pop();
      next[index] = list;
      return next;
    });
  };

  const handleShift = (seconds: number) => {
    setTimings((prev) =>
      prev.map((list) =>
        list.map((value) => Math.max(0, Number((value + seconds).toFixed(2))))
      )
    );
  };

  const findNextNonEmpty = (start: number, direction: 1 | -1) => {
    if (!skipEmpty) return Math.max(0, Math.min(start, lineTexts.length - 1));
    if (lineTexts.length === 0) return 0;
    let idx = start;
    while (idx >= 0 && idx < lineTexts.length) {
      const text = lineTexts[idx]?.trim();
      if (text) return idx;
      idx += direction;
    }
    return Math.max(0, Math.min(start, lineTexts.length - 1));
  };

  const goNext = () => {
    setActiveIndex((prev) =>
      findNextNonEmpty(Math.min(prev + 1, lineTexts.length - 1), 1)
    );
  };

  const goPrev = () => {
    setActiveIndex((prev) => findNextNonEmpty(Math.max(prev - 1, 0), -1));
  };

  const handleMarkAndNext = () => {
    handleMark(activeIndex);
    goNext();
  };

  const audioSrc = useMemo(() => {
    if (!audioUrl) return null;
    const match = audioUrl.match(/drive\.google\.com\/uc\?export=download&id=([^&]+)/i);
    if (match && match[1]) {
      return `/api/audio?id=${match[1]}`;
    }
    return audioUrl;
  }, [audioUrl]);

  return (
    <section className="mt-6 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
      <p className="text-xs uppercase tracking-[0.3em] text-slate-500">Sincronizar letra (admin)</p>
      <p className="mt-2 text-sm text-slate-600">
        Reproduce el audio y marca el inicio de cada línea. Solo visible para administradores.
      </p>

      {audioSrc ? (
        <div className="mt-3">
          <audio ref={audioRef} controls preload="metadata" className="w-full">
            <source src={audioSrc} />
            Tu navegador no soporta audio.
          </audio>
        </div>
      ) : (
        <p className="mt-3 text-sm text-amber-600">Agrega un audio para poder sincronizar.</p>
      )}

      <div className="mt-4 flex flex-wrap items-center gap-2">
        <button
          type="button"
          onClick={() => setSkipEmpty((v) => !v)}
          className={`inline-flex items-center rounded-full border px-3 py-1.5 text-xs font-semibold transition ${
            skipEmpty
              ? "border-emerald-300 bg-emerald-50 text-emerald-700"
              : "border-slate-200 bg-white text-slate-600 hover:bg-slate-50"
          }`}
        >
          {skipEmpty ? "Saltando vacias" : "Permitir vacias"}
        </button>
        <Button type="button" size="sm" onClick={handleMarkAndNext} disabled={!audioUrl}>
          Marcar y siguiente
        </Button>
        <Button type="button" size="sm" variant="outline" onClick={goPrev} disabled={activeIndex === 0}>
          Anterior
        </Button>
        <Button type="button" size="sm" variant="outline" onClick={goNext} disabled={activeIndex >= lineTexts.length - 1}>
          Siguiente
        </Button>
        <Button type="button" size="sm" variant="outline" onClick={() => handleShift(-0.5)}>
          -0.5s
        </Button>
        <Button type="button" size="sm" variant="outline" onClick={() => handleShift(0.5)}>
          +0.5s
        </Button>
        <Button type="button" size="sm" variant="outline" onClick={() => handleShift(-1)}>
          -1s
        </Button>
        <Button type="button" size="sm" variant="outline" onClick={() => handleShift(1)}>
          +1s
        </Button>
      </div>

      <div className="mt-4 space-y-2">
        {lineTexts.map((text, index) => (
          <div
            key={`linea-${index}`}
            className={`flex flex-wrap items-center gap-2 rounded-xl border px-3 py-2 ${
              index === activeIndex
                ? "border-emerald-300 bg-emerald-50"
                : "border-slate-200 bg-slate-50"
            }`}
          >
            <span className="text-xs font-semibold text-slate-500">{index + 1}.</span>
            <span className="flex-1 text-sm text-slate-800">{text || "(línea vacía)"}</span>
            <span className="text-xs font-semibold text-slate-600 min-w-[54px] text-right">
              {timings[index].length > 0
                ? `${timings[index][timings[index].length - 1].toFixed(2)}s`
                : "--"}
            </span>
            <Button
              type="button"
              size="sm"
              onClick={() => {
                setActiveIndex(index);
                handleMark(index);
              }}
              disabled={!audioUrl}
            >
              Marcar
            </Button>
            <Button type="button" size="sm" variant="outline" onClick={() => setActiveIndex(findNextNonEmpty(index, 1))}>
              Ir aquí
            </Button>
            <Button type="button" size="sm" variant="outline" onClick={() => handleUndo(index)} disabled={timings[index].length === 0}>
              Deshacer
            </Button>
            <Button type="button" size="sm" variant="outline" onClick={() => handleClear(index)} disabled={timings[index].length === 0}>
              Limpiar
            </Button>
            {timings[index].length > 1 ? (
              <span className="text-[11px] text-slate-500">{timings[index].length} marcas</span>
            ) : null}
          </div>
        ))}
      </div>

      <input type="hidden" name="letra_tiempos" value={JSON.stringify(timings)} />
    </section>
  );
}
