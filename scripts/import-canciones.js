/* eslint-disable @typescript-eslint/no-require-imports */
const fs = require("fs");
const path = require("path");
const { createPool } = require("./pg-config");

const DEFAULT_INPUT_PATH = path.join(__dirname, "..", "data", "canciones.json");

function toSlug(text) {
  return String(text || "")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

function toNullableString(value) {
  if (value === undefined || value === null) return null;
  const text = String(value).trim();
  return text.length > 0 ? text : null;
}

function readSongs(inputPath) {
  if (!fs.existsSync(inputPath)) {
    throw new Error(`No existe el archivo: ${inputPath}`);
  }

  const raw = fs.readFileSync(inputPath, "utf8");
  let data;
  try {
    data = JSON.parse(raw);
  } catch (error) {
    throw new Error(`JSON invalido en ${inputPath}: ${error.message}`);
  }

  if (!Array.isArray(data)) {
    throw new Error("El archivo debe contener un arreglo JSON de canciones.");
  }

  const clean = [];
  for (let i = 0; i < data.length; i++) {
    const row = data[i] ?? {};
    const titulo = toNullableString(row.titulo);
    const letra = toNullableString(row.letra);

    if (!titulo) {
      throw new Error(`Fila ${i + 1}: falta 'titulo'.`);
    }

    if (!letra) {
      throw new Error(`Fila ${i + 1}: falta 'letra'.`);
    }

    const slug = toNullableString(row.slug) || toSlug(titulo);
    if (!slug) {
      throw new Error(`Fila ${i + 1}: no se pudo generar 'slug' para "${titulo}".`);
    }

    clean.push({
      titulo,
      slug,
      autor: toNullableString(row.autor),
      instrumento: toNullableString(row.instrumento),
      tono_original: toNullableString(row.tono_original),
      categoria: toNullableString(row.categoria),
      tiempo_liturgico: toNullableString(row.tiempo_liturgico),
      letra,
    });
  }

  return clean;
}

function dedupeBySlug(items) {
  const seen = new Map();
  for (const item of items) {
    seen.set(item.slug, item);
  }
  return Array.from(seen.values());
}

async function main() {
  const inputPath = process.argv[2]
    ? path.resolve(process.argv[2])
    : DEFAULT_INPUT_PATH;

  const songsRaw = readSongs(inputPath);
  const songs = dedupeBySlug(songsRaw);

  if (songs.length === 0) {
    console.log("No hay canciones para importar.");
    return;
  }

  const pool = createPool();

  for (const song of songs) {
    await pool.query(
      `
        INSERT INTO canciones (
          titulo,
          slug,
          autor,
          instrumento,
          tono_original,
          categoria,
          tiempo_liturgico,
          letra
        )
        VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
        ON CONFLICT (slug) DO UPDATE SET
          titulo = EXCLUDED.titulo,
          autor = EXCLUDED.autor,
          instrumento = EXCLUDED.instrumento,
          tono_original = EXCLUDED.tono_original,
          categoria = EXCLUDED.categoria,
          tiempo_liturgico = EXCLUDED.tiempo_liturgico,
          letra = EXCLUDED.letra
      `,
      [
        song.titulo,
        song.slug,
        song.autor,
        song.instrumento,
        song.tono_original,
        song.categoria,
        song.tiempo_liturgico,
        song.letra,
      ]
    );
  }

  await pool.end();
  console.log(`Importacion completada: ${songs.length} canciones procesadas.`);
}

main().catch(error => {
  console.error(error);
  process.exit(1);
});
