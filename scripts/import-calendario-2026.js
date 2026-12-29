/* eslint-disable @typescript-eslint/no-require-imports */
const fs = require("fs");
const path = require("path");
const { createPool } = require("./pg-config");

const INPUT_PATH = path.join(__dirname, "..", "data", "calendario_2026.txt");

const MONTHS = new Map([
  ["Enero", 0],
  ["Febrero", 1],
  ["Marzo", 2],
  ["Abril", 3],
  ["Mayo", 4],
  ["Junio", 5],
  ["Julio", 6],
  ["Agosto", 7],
  ["Septiembre", 8],
  ["Octubre", 9],
  ["Noviembre", 10],
  ["Diciembre", 11],
]);

const TIME_ALIASES = new Map([
  ["Adviento", "Adviento"],
  ["Cuaresma", "Cuaresma"],
  ["Tiempo Ordinario", "Tiempo Ordinario"],
  ["Tiempo de Navidad", "Navidad"],
  ["Navidad", "Navidad"],
  ["Tiempo Pascual", "Pascua"],
  ["Triduo Pascual", "Pascua"],
  ["Pascua", "Pascua"],
]);

function isRoman(line) {
  return /^[IVX]+$/.test(line);
}

function isRankOnly(line) {
  return /^(S|F|M|m|m\*)$/.test(line);
}

function parseDayLine(line) {
  const match = line.match(/^(\d{1,2})\s+(.+)$/);
  if (!match) return null;
  const day = Number(match[1]);
  if (Number.isNaN(day) || day < 1 || day > 31) return null;

  const rest = match[2].trim();
  const tokens = rest.split(/\s+/);
  const possibleRank = tokens[tokens.length - 1];
  const rank = /^(S|F|M|m|m\*)$/.test(possibleRank) ? possibleRank : null;
  return { day, rank };
}

function toISODate(year, monthIndex, day) {
  const mm = String(monthIndex + 1).padStart(2, "0");
  const dd = String(day).padStart(2, "0");
  return `${year}-${mm}-${dd}`;
}

function buildCelebracion(mainRank, mainText, memorias) {
  const lines = [];
  if (mainText) {
    lines.push(mainRank ? `${mainRank}: ${mainText}` : mainText);
  }
  for (const mem of memorias) {
    const prefix = mem.rank ? `${mem.rank}: ` : "";
    lines.push(`${prefix}${mem.text}`);
  }
  return lines.join("\n");
}

function parseCalendar(text, year) {
  const lines = text
    .split(/\r?\n/)
    .map(line => line.trim())
    .filter(line => line.length > 0);

  let currentMonth = null;
  let currentTime = null;
  let currentEntry = null;
  let pendingRank = null;

  const entries = [];

  const flushEntry = () => {
    if (!currentEntry) return;
    const celebracion = buildCelebracion(
      currentEntry.mainRank,
      currentEntry.mainText,
      currentEntry.memorias
    );
    entries.push({
      date: currentEntry.date,
      tiempo: currentEntry.tiempo,
      celebracion,
    });
    currentEntry = null;
  };

  for (const line of lines) {
    if (MONTHS.has(line)) {
      flushEntry();
      currentMonth = MONTHS.get(line);
      continue;
    }

    if (TIME_ALIASES.has(line)) {
      flushEntry();
      currentTime = TIME_ALIASES.get(line);
      continue;
    }

    if (isRoman(line)) {
      continue;
    }

    const dayInfo = parseDayLine(line);
    if (dayInfo) {
      flushEntry();
      if (currentMonth === null || !currentTime) {
        throw new Error(`Falta mes o tiempo antes de: ${line}`);
      }
      currentEntry = {
        date: toISODate(year, currentMonth, dayInfo.day),
        tiempo: currentTime,
        mainRank: dayInfo.rank,
        mainText: "",
        memorias: [],
      };
      pendingRank = null;
      continue;
    }

    if (!currentEntry) {
      continue;
    }

    if (isRankOnly(line)) {
      pendingRank = line;
      continue;
    }

    if (!currentEntry.mainText) {
      if (!currentEntry.mainRank && pendingRank) {
        currentEntry.mainRank = pendingRank;
      }
      currentEntry.mainText = line;
      pendingRank = null;
      continue;
    }

    currentEntry.memorias.push({
      rank: pendingRank,
      text: line,
    });
    pendingRank = null;
  }

  flushEntry();
  return entries;
}

async function main() {
  if (!fs.existsSync(INPUT_PATH)) {
    throw new Error(`No existe el archivo: ${INPUT_PATH}`);
  }

  const text = fs.readFileSync(INPUT_PATH, "utf8");
  const entries = parseCalendar(text, 2026);

  const pool = createPool();

  const { rows: times } = await pool.query("SELECT id, nombre FROM tiempos_liturgicos");
  const timeMap = new Map(times.map(row => [row.nombre, row.id]));

  const missingTimes = new Set();
  for (const entry of entries) {
    if (!timeMap.has(entry.tiempo)) missingTimes.add(entry.tiempo);
  }
  if (missingTimes.size > 0) {
    throw new Error(`Faltan tiempos liturgicos: ${Array.from(missingTimes).join(", ")}`);
  }

  await pool.query(
    "DELETE FROM calendario_liturgico WHERE fecha_inicio >= $1 AND fecha_inicio <= $2",
    ["2026-01-01", "2026-12-31"]
  );

  for (const entry of entries) {
    await pool.query(
      "INSERT INTO calendario_liturgico (fecha_inicio, fecha_fin, tiempo_id, celebracion) VALUES ($1, $2, $3, $4)",
      [entry.date, entry.date, timeMap.get(entry.tiempo), entry.celebracion]
    );
  }
  await pool.end();

  console.log(`Insertadas ${entries.length} filas para 2026.`);
}

main().catch(err => {
  console.error(err);
  process.exit(1);
});
