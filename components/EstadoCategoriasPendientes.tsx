"use client";

import { useEffect, useMemo, useState } from "react";
import { etiquetaCategoria, normalizarTexto } from "@/lib/categorias";
import {
  REPERTORIO_UPDATED_EVENT,
  getCategoriaAsignadaNormalizada,
  getRepertorio,
  type RepertorioItem,
} from "@/lib/repertorio";

type Props = {
  categorias: readonly string[];
};

export default function EstadoCategoriasPendientes({ categorias }: Props) {
  const [items, setItems] = useState<RepertorioItem[]>(() => getRepertorio());
  const [expanded, setExpanded] = useState(false);
  const [showReminder, setShowReminder] = useState(false);

  useEffect(() => {
    function refresh() {
      setItems(getRepertorio());
    }

    window.addEventListener(REPERTORIO_UPDATED_EVENT, refresh);
    window.addEventListener("storage", refresh);

    return () => {
      window.removeEventListener(REPERTORIO_UPDATED_EVENT, refresh);
      window.removeEventListener("storage", refresh);
    };
  }, []);

  const { pendientes, cubiertas } = useMemo(() => {
    const categoriasCubiertas = new Set(
      items.map(item => getCategoriaAsignadaNormalizada(item)).filter(Boolean)
    );

    const pendientesLocales = categorias.filter(
      categoria => !categoriasCubiertas.has(normalizarTexto(categoria))
    );

    return {
      pendientes: pendientesLocales,
      cubiertas: categorias.length - pendientesLocales.length,
    };
  }, [categorias, items]);

  const isComplete = pendientes.length === 0;

  useEffect(() => {
    if (items.length === 0) {
      setShowReminder(false);
      return;
    }

    if (isComplete || expanded) {
      setShowReminder(false);
      return;
    }

    setShowReminder(true);
    const timer = window.setTimeout(() => setShowReminder(false), 4200);
    return () => window.clearTimeout(timer);
  }, [isComplete, expanded, pendientes.length, cubiertas]);

  if (items.length === 0) return null;

  // Botón integrado en el header
  return (
    <div className="relative inline-flex items-center">
      <button
        type="button"
        onClick={() => {
          setShowReminder(false);
          setExpanded(!expanded);
        }}
        className={`flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-xs font-semibold transition-all ${
          isComplete
            ? "border-emerald-300 bg-emerald-50 text-emerald-700 hover:bg-emerald-100"
            : "border-amber-300 bg-amber-50 text-amber-700 hover:bg-amber-100"
        }`}
      >
        {isComplete ? (
          <svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
            <polyline points="20 6 9 17 4 12" />
          </svg>
        ) : (
          <svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <circle cx="12" cy="12" r="10" />
            <line x1="12" y1="8" x2="12" y2="12" />
            <line x1="12" y1="16" x2="12.01" y2="16" />
          </svg>
        )}
        <span className="hidden sm:inline">
          {isComplete ? "Completo" : `${cubiertas}/${categorias.length}`}
        </span>
        <span className="sm:hidden">{cubiertas}/{categorias.length}</span>
        <svg
          xmlns="http://www.w3.org/2000/svg"
          width="12"
          height="12"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
          className={`transition-transform ${expanded ? "rotate-180" : ""}`}
        >
          <polyline points="6 9 12 15 18 9" />
        </svg>
      </button>

      {showReminder ? (
        <div className="absolute right-[calc(100%+0.5rem)] top-1/2 z-50 w-56 max-w-[78vw] -translate-y-1/2 rounded-xl border border-amber-200 bg-amber-50 px-3 py-2 text-xs font-medium text-amber-800 shadow-lg sm:w-64">
          <p className="whitespace-normal leading-5">Pendientes: {pendientes.map(cat => etiquetaCategoria(normalizarTexto(cat))).join(", ")}</p>
          <div className="absolute -right-1 top-1/2 h-2 w-2 -translate-y-1/2 rotate-45 border-r border-t border-amber-200 bg-amber-50" />
        </div>
      ) : null}

      {expanded && (
        <div className="absolute right-0 top-full z-50 mt-2 w-56 rounded-xl border border-slate-200 bg-white p-3 shadow-xl">
          <div className="mb-2 flex items-center justify-between border-b border-slate-100 pb-2">
            <span className="text-xs font-semibold text-slate-600">Pendiente:</span>
            <span className={`text-xs font-bold ${isComplete ? "text-emerald-600" : "text-amber-600"}`}>
              {cubiertas}/{categorias.length}
            </span>
          </div>
          
          {isComplete ? (
            <p className="text-xs text-emerald-600 text-center py-2">
              ✓ Todas las categorías cubiertas
            </p>
          ) : (
            <div className="flex flex-wrap gap-1.5">
              {pendientes.map(categoria => (
                <span
                  key={categoria}
                  className="rounded-full border border-amber-200 bg-amber-50 px-2 py-0.5 text-[10px] font-medium text-amber-700"
                >
                  {etiquetaCategoria(normalizarTexto(categoria))}
                </span>
              ))}
            </div>
          )}
          
          <div className="mt-2 border-t border-slate-100 pt-2">
            <a
              href="/repertorio"
              className="flex items-center justify-center gap-1.5 rounded-lg bg-slate-100 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-200"
            >
              <svg xmlns="http://www.w3.org/2000/svg" width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <path d="M4 19.5v-15A2.5 2.5 0 0 1 6.5 2H20v20H6.5a2.5 2.5 0 0 1 0-5H20"/>
              </svg>
              Ver repertorio completo
            </a>
          </div>
        </div>
      )}
    </div>
  );
}
