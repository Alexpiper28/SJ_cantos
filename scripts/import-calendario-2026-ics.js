/* eslint-disable @typescript-eslint/no-require-imports */
const fs = require("fs");
const path = require("path");
const { createPool } = require("./pg-config");

const DEFAULT_ICS_PATH = path.join(
  "C:",
  "Users",
  "Usuario",
  "Downloads",
  "2026-es-PE.ics"
);

const RANK_ORDER = {
  S: 5,
  F: 4,
  M: 3,
  m: 2,
  "m*": 1,
  null: 0,
  undefined: 0,
};

function unfoldLines(text) {
  const rawLines = text.split(/\r?\n/);
  const lines = [];
  for (const line of rawLines) {
    if (line.startsWith(" ") || line.startsWith("\t")) {
      const prev = lines.pop() ?? "";
      lines.push(prev + line.slice(1));
    } else {
      lines.push(line);
    }
  }
  return lines;
}

function unescapeIcs(value) {
  return value
    .replace(/\\\\/g, "\\")
    .replace(/\\n/g, "\n")
    .replace(/\\,/g, ",")
    .replace(/\\;/g, ";");
}

function parseSummary(summary) {
  const cleaned = summary.replace(/^[^\[]*\[/, "[");
  const match = cleaned.match(/^\[(S|F|M|m|m\*)\]\s*(.*)$/);
  if (match) {
    return { rank: match[1], title: match[2].trim() };
  }
  return { rank: null, title: summary.trim() };
}

function toISODate(dateStr) {
  return `${dateStr.slice(0, 4)}-${dateStr.slice(4, 6)}-${dateStr.slice(6, 8)}`;
}

function dateFromISO(iso) {
  const [y, m, d] = iso.split("-").map(Number);
  return new Date(y, m - 1, d);
}

function inRange(date, start, end) {
  return date >= start && date <= end;
}

function seasonFor(isoDate) {
  const d = dateFromISO(isoDate);

  const navidadInicio = new Date(2026, 0, 1);
  const navidadFin = new Date(2026, 0, 11);

  const cuaresmaInicio = new Date(2026, 1, 18);
  const cuaresmaFin = new Date(2026, 3, 1);

  const triduoInicio = new Date(2026, 3, 2);
  const triduoFin = new Date(2026, 3, 4);

  const pascuaInicio = new Date(2026, 3, 5);
  const pascuaFin = new Date(2026, 4, 24);

  const ordinarioInicio1 = new Date(2026, 0, 12);
  const ordinarioFin1 = new Date(2026, 1, 17);

  const ordinarioInicio2 = new Date(2026, 4, 25);
  const ordinarioFin2 = new Date(2026, 10, 28);

  const advientoInicio = new Date(2026, 10, 29);
  const advientoFin = new Date(2026, 11, 24);

  const navidadInicio2 = new Date(2026, 11, 25);
  const navidadFin2 = new Date(2026, 11, 31);

  if (inRange(d, navidadInicio, navidadFin)) return "Navidad";
  if (inRange(d, cuaresmaInicio, cuaresmaFin)) return "Cuaresma";
  if (inRange(d, triduoInicio, triduoFin)) return "Pascua";
  if (inRange(d, pascuaInicio, pascuaFin)) return "Pascua";
  if (inRange(d, ordinarioInicio1, ordinarioFin1)) return "Tiempo Ordinario";
  if (inRange(d, ordinarioInicio2, ordinarioFin2)) return "Tiempo Ordinario";
  if (inRange(d, advientoInicio, advientoFin)) return "Adviento";
  if (inRange(d, navidadInicio2, navidadFin2)) return "Navidad";

  throw new Error(`Fecha fuera de rangos 2026: ${isoDate}`);
}

function buildCelebracion(main, memorias) {
  const lines = [];
  if (main) {
    lines.push(main.rank ? `${main.rank}: ${main.title}` : main.title);
  }
  for (const mem of memorias) {
    const prefix = mem.rank ? `${mem.rank}: ` : "";
    lines.push(`${prefix}${mem.title}`);
  }
  return lines.join("\n");
}

async function main() {
  const icsPath = process.argv[2] || DEFAULT_ICS_PATH;
  if (!fs.existsSync(icsPath)) {
    throw new Error(`No existe el archivo: ${icsPath}`);
  }

  const raw = fs.readFileSync(icsPath, "utf8");
  const lines = unfoldLines(raw);

  const events = [];
  let current = null;

  for (const line of lines) {
    if (line === "BEGIN:VEVENT") {
      current = {};
      continue;
    }
    if (line === "END:VEVENT") {
      if (current?.date && current?.summary) {
        events.push(current);
      }
      current = null;
      continue;
    }
    if (!current) continue;

    if (line.startsWith("DTSTART;VALUE=DATE:")) {
      current.date = toISODate(line.split(":")[1]);
    } else if (line.startsWith("SUMMARY:")) {
      current.summary = unescapeIcs(line.slice("SUMMARY:".length));
    }
  }

  const byDate = new Map();
  for (const event of events) {
    if (!event.date.startsWith("2026-")) continue;
    const parsed = parseSummary(event.summary);
    const list = byDate.get(event.date) ?? [];
    list.push({ rank: parsed.rank, title: parsed.title });
    byDate.set(event.date, list);
  }

  const pool = createPool();

  const { rows: times } = await pool.query("SELECT id, nombre FROM tiempos_liturgicos");
  const timeMap = new Map(times.map(row => [row.nombre, row.id]));

  const missing = ["Adviento", "Navidad", "Cuaresma", "Pascua", "Tiempo Ordinario"].filter(
    name => !timeMap.has(name)
  );
  if (missing.length > 0) {
    throw new Error(`Faltan tiempos_liturgicos: ${missing.join(", ")}`);
  }

  await pool.query(
    "DELETE FROM calendario_liturgico WHERE fecha_inicio >= $1 AND fecha_inicio <= $2",
    ["2026-01-01", "2026-12-31"]
  );

  let inserted = 0;
  for (const [date, items] of byDate.entries()) {
    items.sort((a, b) => (RANK_ORDER[b.rank] ?? 0) - (RANK_ORDER[a.rank] ?? 0));
    const [main, ...memorias] = items;
    const celebracion = buildCelebracion(main, memorias);
    const tiempo = seasonFor(date);
    await pool.query(
      "INSERT INTO calendario_liturgico (fecha_inicio, fecha_fin, tiempo_id, celebracion) VALUES ($1, $2, $3, $4)",
      [date, date, timeMap.get(tiempo), celebracion]
    );
    inserted += 1;
  }
  await pool.end();

  console.log(`Insertadas ${inserted} filas para 2026 desde ICS.`);
}

main().catch(err => {
  console.error(err);
  process.exit(1);
});
