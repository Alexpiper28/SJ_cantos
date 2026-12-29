import {
  categoriasLiturgicasDesdeTexto,
  etiquetaCategoria,
  normalizarTexto,
} from "@/lib/categorias";

export type SongRepertorioItem = {
  tipo?: "song";
  slug: string;
  titulo: string;
  categoria: string | null;
  tiempo_liturgico: string | null;
  categoria_asignada?: string | null;
};

export type CustomRepertorioItem = {
  tipo: "custom_block";
  slug: string;
  titulo: string;
};

export type CustomSongRepertorioItem = {
  tipo: "custom_song";
  slug: string;
  titulo: string;
  parent_slug: string;
  song_slug?: string;
};

export type RepertorioItem =
  | SongRepertorioItem
  | CustomRepertorioItem
  | CustomSongRepertorioItem;

export const MAX_REPERTORIO_ITEMS = 9;
export const REPERTORIO_UPDATED_EVENT = "repertorio:updated";

export type AddRepertorioResult =
  | {
      ok: true;
      items: RepertorioItem[];
    }
  | {
      ok: false;
      code: "duplicate_song" | "max_items" | "category_taken";
      items: RepertorioItem[];
      existingItem?: RepertorioItem;
      conflictingCategory?: string;
    };

export type AddRepertorioOptions = {
  preferredCategory?: string | null;
};

const STORAGE_KEY = "repertorio_misa_v1";

function isBrowser() {
  return typeof window !== "undefined";
}

function notifyRepertorioUpdated() {
  if (!isBrowser()) return;
  window.dispatchEvent(new Event(REPERTORIO_UPDATED_EVENT));
}

export function getCategoriaAsignadaNormalizada(item: RepertorioItem) {
  if (item.tipo && item.tipo !== "song") return null;
  const asignada = normalizarTexto(item.categoria_asignada);
  if (asignada) return asignada;

  const categorias = categoriasLiturgicasDesdeTexto(item.categoria);
  if (categorias.length > 0) return categorias[0];

  return null;
}

export function getCategoriaAsignadaEtiqueta(item: RepertorioItem) {
  const categoria = getCategoriaAsignadaNormalizada(item);
  return categoria ? etiquetaCategoria(categoria) : null;
}

export function categoriaAsignadaCoincide(item: RepertorioItem, categoriaObjetivo: string) {
  return getCategoriaAsignadaNormalizada(item) === normalizarTexto(categoriaObjetivo);
}

export function getRepertorio(): RepertorioItem[] {
  if (!isBrowser()) return [];
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];

    return parsed
      .filter(item => item && typeof item.slug === "string")
      .map(item => {
        const tipo =
          item.tipo === "custom" || item.tipo === "custom_block" || item.tipo === "custom_song"
            ? item.tipo
            : "song";
        if (item.tipo === "spacer") {
          return null;
        }
        if (tipo === "custom" || tipo === "custom_block") {
          return {
            tipo: "custom_block",
            slug: String(item.slug),
            titulo: typeof item.titulo === "string" ? item.titulo : "Bloque",
          } as RepertorioItem;
        }
        if (tipo === "custom_song") {
          return {
            tipo,
            slug: String(item.slug),
            titulo: typeof item.titulo === "string" ? item.titulo : "Cancion",
            parent_slug: typeof item.parent_slug === "string" ? item.parent_slug : "",
            song_slug: typeof item.song_slug === "string" ? item.song_slug : undefined,
          } as RepertorioItem;
        }

        const categoriaAsignada = normalizarTexto(item.categoria_asignada);
        return {
          ...item,
          tipo: "song",
          categoria_asignada: categoriaAsignada ? etiquetaCategoria(categoriaAsignada) : undefined,
        } as RepertorioItem;
      })
      .filter((item): item is RepertorioItem => Boolean(item));
  } catch {
    return [];
  }
}

export function saveRepertorio(items: RepertorioItem[]) {
  if (!isBrowser()) return;
  window.localStorage.setItem(STORAGE_KEY, JSON.stringify(items));
  notifyRepertorioUpdated();
}

export function createCustomRepertorioId(prefix: string) {
  return `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
}

export function addRepertorioItem(
  item: SongRepertorioItem,
  options?: AddRepertorioOptions
): AddRepertorioResult {
  const current = getRepertorio();
  const currentSongs = current.filter(isSongRepertorioItem);

  const existing = currentSongs.find(c => c.slug === item.slug);
  if (existing) {
    return {
      ok: false,
      code: "duplicate_song",
      items: current,
      existingItem: existing,
      conflictingCategory: getCategoriaAsignadaEtiqueta(existing) || undefined,
    };
  }

  if (currentSongs.length >= MAX_REPERTORIO_ITEMS) {
    return { ok: false, code: "max_items", items: current };
  }

  const categoriasCandidatas = categoriasLiturgicasDesdeTexto(item.categoria);
  const categoriasOcupadas = new Set(
    currentSongs.map(existingItem => getCategoriaAsignadaNormalizada(existingItem)).filter(Boolean)
  );

  const preferredCategory = normalizarTexto(options?.preferredCategory);

  if (categoriasCandidatas.length > 0) {
    if (preferredCategory) {
      const existingInPreferred = currentSongs.find(
        existingItem => getCategoriaAsignadaNormalizada(existingItem) === preferredCategory
      );

      if (existingInPreferred) {
        return {
          ok: false,
          code: "category_taken",
          items: current,
          existingItem: existingInPreferred,
          conflictingCategory: etiquetaCategoria(preferredCategory),
        };
      }

      const next = [...current, { ...item, categoria_asignada: etiquetaCategoria(preferredCategory) }];
      saveRepertorio(next);
      return { ok: true, items: next };
    }

    const categoriaLibre = categoriasCandidatas.find(cat => !categoriasOcupadas.has(cat));

    if (!categoriaLibre) {
      const conflictingItem = currentSongs.find(existingItem => {
        const assigned = getCategoriaAsignadaNormalizada(existingItem);
        return assigned ? categoriasCandidatas.includes(assigned) : false;
      });

      const conflictingCategory = conflictingItem
        ? getCategoriaAsignadaEtiqueta(conflictingItem)
        : etiquetaCategoria(categoriasCandidatas[0]);

      return {
        ok: false,
        code: "category_taken",
        items: current,
        existingItem: conflictingItem,
        conflictingCategory: conflictingCategory || undefined,
      };
    }

    const next = [...current, { ...item, categoria_asignada: etiquetaCategoria(categoriaLibre) }];
    saveRepertorio(next);
    return { ok: true, items: next };
  }

  const next = [
    ...current,
    { ...item, categoria_asignada: preferredCategory ? etiquetaCategoria(preferredCategory) : null },
  ];
  saveRepertorio(next);
  return { ok: true, items: next };
}

export function upsertRepertorioItem(item: SongRepertorioItem) {
  return addRepertorioItem(item).items;
}

export function removeRepertorioItem(slug: string) {
  const current = getRepertorio();
  const next = current.filter(item => item.slug !== slug);
  saveRepertorio(next);
  return next;
}

export function isSongRepertorioItem(item: RepertorioItem): item is SongRepertorioItem {
  return !item.tipo || item.tipo === "song";
}

export function addCustomSongToBlock(blockSlug: string, titulo: string, songSlug?: string) {
  const current = getRepertorio();
  const existsBlock = current.some(item => item.tipo === "custom_block" && item.slug === blockSlug);
  if (!existsBlock) return current;

  const next = [
    ...current,
    {
      tipo: "custom_song" as const,
      slug: createCustomRepertorioId("custom-song"),
      titulo,
      parent_slug: blockSlug,
      song_slug: songSlug,
    },
  ];
  saveRepertorio(next);
  return next;
}

export function clearRepertorio() {
  if (!isBrowser()) return;
  window.localStorage.removeItem(STORAGE_KEY);
  notifyRepertorioUpdated();
}
