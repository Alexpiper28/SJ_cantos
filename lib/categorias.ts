export function normalizarTexto(valor: string | null | undefined) {
  return String(valor || "")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .trim()
    .toLowerCase();
}

export function categoriasLiturgicasDesdeTexto(categoria: string | null | undefined) {
  const raw = String(categoria || "");

  const categorias = raw
    .split(/[,;/|]+/)
    .map(parte => normalizarTexto(parte))
    .filter(Boolean);

  return Array.from(new Set(categorias));
}

export function hasCategoriaLiturgica(
  categoriasCancion: string | null | undefined,
  categoriaObjetivo: string | null | undefined
) {
  const objetivo = normalizarTexto(categoriaObjetivo);
  if (!objetivo) return false;

  return categoriasLiturgicasDesdeTexto(categoriasCancion).includes(objetivo);
}

export function categoriaCoincidente(
  categoriasA: string | null | undefined,
  categoriasB: string | null | undefined
) {
  const setA = new Set(categoriasLiturgicasDesdeTexto(categoriasA));
  const categoriasBNormalizadas = categoriasLiturgicasDesdeTexto(categoriasB);

  for (const categoria of categoriasBNormalizadas) {
    if (setA.has(categoria)) return categoria;
  }

  return null;
}

export function etiquetaCategoria(categoria: string) {
  return categoria.length > 0 ? categoria.charAt(0).toUpperCase() + categoria.slice(1) : categoria;
}
