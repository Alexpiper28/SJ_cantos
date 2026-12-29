"use client";

import { useCallback, useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { Button } from "@/components/ui/button";
import { categoriasLiturgicasDesdeTexto, etiquetaCategoria } from "@/lib/categorias";
import {
  MAX_REPERTORIO_ITEMS,
  REPERTORIO_UPDATED_EVENT,
  addRepertorioItem,
  categoriaAsignadaCoincide,
  getCategoriaAsignadaEtiqueta,
  isSongRepertorioItem,
  type SongRepertorioItem,
  getRepertorio,
  removeRepertorioItem,
} from "@/lib/repertorio";

type Props = {
  item: SongRepertorioItem;
  mode?: "toggle" | "addOnly";
  categoriaContexto?: string;
};

type Notice = {
  kind: "error" | "success";
  message: string;
};

type ButtonState = {
  selected: boolean;
  addedElsewhere: boolean;
  assignedLabel: string | null;
};

export default function RepertorioToggleButton({ item, mode = "toggle", categoriaContexto }: Props) {
  const normalizedContext = categoriaContexto
    ? categoriasLiturgicasDesdeTexto(categoriaContexto)[0] ?? null
    : null;
  const computeState = useCallback((): ButtonState => {
    const existing = getRepertorio().find(
      song => isSongRepertorioItem(song) && song.slug === item.slug
    );
    if (!existing) {
      return { selected: false, addedElsewhere: false, assignedLabel: null };
    }

    const assignedLabel = getCategoriaAsignadaEtiqueta(existing);

    if (mode === "addOnly" && categoriaContexto) {
      const selectedHere = categoriaAsignadaCoincide(existing, categoriaContexto);
      return {
        selected: selectedHere,
        addedElsewhere: !selectedHere,
        assignedLabel,
      };
    }

    return { selected: true, addedElsewhere: false, assignedLabel };
  }, [item.slug, mode, categoriaContexto]);

  const [state, setState] = useState<ButtonState>(() => computeState());
  const [notice, setNotice] = useState<Notice | null>(null);
  const [categoryModalOpen, setCategoryModalOpen] = useState(false);
  const [categoryOptions, setCategoryOptions] = useState<string[]>([]);

  useEffect(() => {
    function syncFromStorage() {
      setState(computeState());
    }

    window.addEventListener(REPERTORIO_UPDATED_EVENT, syncFromStorage);
    window.addEventListener("storage", syncFromStorage);

    return () => {
      window.removeEventListener(REPERTORIO_UPDATED_EVENT, syncFromStorage);
      window.removeEventListener("storage", syncFromStorage);
    };
  }, [computeState]);

  useEffect(() => {
    if (!notice) return;
    const timer = window.setTimeout(() => setNotice(null), 2800);
    return () => window.clearTimeout(timer);
  }, [notice]);

  function openCategoryModal() {
    const categorias = categoriasLiturgicasDesdeTexto(item.categoria);
    if (categorias.length <= 1) return false;
    setCategoryOptions(categorias);
    setCategoryModalOpen(true);
    return true;
  }

  function attemptAdd(preferredCategory?: string | null) {
    const result = addRepertorioItem(item, {
      preferredCategory: preferredCategory ?? (mode === "addOnly" ? categoriaContexto : undefined),
    });

    if (!result.ok) {
      if (result.code === "duplicate_song") {
        const origen = result.conflictingCategory || "otra categoria";
        setNotice({ kind: "error", message: `Esta cancion ya esta agregada en ${origen}.` });
        setState(computeState());
        return;
      }

      if (result.code === "max_items") {
        setNotice({
          kind: "error",
          message: `Llegaste al limite: maximo ${MAX_REPERTORIO_ITEMS} canciones.`,
        });
        return;
      }

      if (result.code === "category_taken") {
        const categoria = result.conflictingCategory || categoriaContexto || item.categoria || "esta categoria";
        const existente = result.existingItem?.titulo;
        setNotice({
          kind: "error",
          message: existente
            ? `Ya hay una cancion en ${categoria}: "${existente}".`
            : `Ya tienes una cancion en ${categoria}.`,
        });
      }

      return;
    }

    const addedItem = result.items.find(
      song => isSongRepertorioItem(song) && song.slug === item.slug
    );
    const assignedLabel = addedItem ? getCategoriaAsignadaEtiqueta(addedItem) : null;

    setState(computeState());
    setNotice({
      kind: "success",
      message: `Cancion agregada${assignedLabel ? ` en ${assignedLabel}` : ""}.`,
    });
  }

  function handleToggle() {
    if (state.selected) {
      removeRepertorioItem(item.slug);
      setState(computeState());
      setNotice({
        kind: "success",
        message: `Cancion quitada${categoriaContexto ? ` de ${categoriaContexto}` : ""}.`,
      });
      return;
    }

    if (mode === "addOnly" && state.addedElsewhere) {
      const contexto = categoriaContexto || "esta categoria";
      const origen = state.assignedLabel || "otra categoria";
      setNotice({
        kind: "error",
        message: `Esta cancion ya fue agregada en ${origen}. Para usarla en ${contexto}, quitala y vuelve a agregarla desde ${contexto}.`,
      });
      return;
    }

    if (openCategoryModal()) {
      return;
    }

    attemptAdd();
  }

  const buttonText = state.selected
    ? "Quitar"
    : mode === "addOnly" && state.addedElsewhere
      ? `En ${state.assignedLabel || "otra"}`
      : "Agregar";

  return (
    <div className="relative inline-flex flex-col items-end gap-2">
      <Button
        size="sm"
        variant={state.selected ? "destructive" : "outline"}
        onClick={handleToggle}
      >
        {buttonText}
      </Button>

      {notice ? (
        <p
          role="status"
          aria-live="polite"
          className={`max-w-64 rounded-lg border px-2.5 py-1.5 text-[11px] font-medium shadow-sm ${
            notice.kind === "error"
              ? "border-rose-200 bg-rose-50 text-rose-700"
              : "border-emerald-200 bg-emerald-50 text-emerald-700"
          }`}
        >
          {notice.message}
        </p>
      ) : null}

      {categoryModalOpen && typeof document !== "undefined"
        ? createPortal(
        <div className="fixed inset-0 z-[999] flex items-center justify-center px-4">
          <button
            type="button"
            className="absolute inset-0 bg-slate-900/60"
            aria-label="Cerrar selector de categoria"
            onClick={() => setCategoryModalOpen(false)}
          />
          <div className="relative w-full max-w-sm rounded-2xl border border-slate-200 bg-white p-5 shadow-xl">
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="text-xs uppercase tracking-[0.3em] text-slate-500">Asignar categoria</p>
                <p className="mt-1 text-base font-semibold text-slate-900">{item.titulo}</p>
                <p className="mt-1 text-xs text-slate-500">Elige donde quieres colocarla.</p>
              </div>
              <button
                type="button"
                onClick={() => setCategoryModalOpen(false)}
                className="inline-flex h-8 w-8 items-center justify-center rounded-full border border-slate-200 text-slate-500 transition hover:bg-slate-50"
                aria-label="Cerrar"
              >
                x
              </button>
            </div>

            <div className="mt-4 grid gap-2">
              {categoryOptions.map((categoria) => {
                const etiqueta = etiquetaCategoria(categoria);
                const isContext = normalizedContext ? categoria === normalizedContext : false;
                return (
                  <button
                    key={`${item.slug}-${categoria}`}
                    type="button"
                    onClick={() => {
                      setCategoryModalOpen(false);
                      attemptAdd(categoria);
                    }}
                    className={`flex w-full items-center justify-between rounded-xl border px-3 py-2 text-sm font-semibold transition ${
                      isContext
                        ? "border-emerald-200 bg-emerald-50 text-emerald-800 hover:bg-emerald-100"
                        : "border-slate-200 bg-white text-slate-700 hover:bg-slate-50"
                    }`}
                  >
                    <span>{etiqueta}</span>
                    {isContext ? (
                      <span className="rounded-full bg-emerald-100 px-2 py-0.5 text-[10px] font-semibold text-emerald-700">
                        Sugerida
                      </span>
                    ) : null}
                  </button>
                );
              })}
            </div>
          </div>
        </div>,
        document.body
        )
        : null}
    </div>
  );
}

