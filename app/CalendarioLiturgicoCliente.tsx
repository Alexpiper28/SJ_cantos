"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";

const MONTHS = [
  "Enero",
  "Febrero",
  "Marzo",
  "Abril",
  "Mayo",
  "Junio",
  "Julio",
  "Agosto",
  "Septiembre",
  "Octubre",
  "Noviembre",
  "Diciembre",
];

const WEEKDAYS = ["LU", "MA", "MI", "JU", "VI", "SA", "DO"];

function startOfMonth(date: Date) {
  return new Date(date.getFullYear(), date.getMonth(), 1);
}

function endOfMonth(date: Date) {
  return new Date(date.getFullYear(), date.getMonth() + 1, 0);
}

function addMonths(date: Date, delta: number) {
  return new Date(date.getFullYear(), date.getMonth() + delta, 1);
}

function toISODate(date: Date) {
  const yyyy = date.getFullYear();
  const mm = String(date.getMonth() + 1).padStart(2, "0");
  const dd = String(date.getDate()).padStart(2, "0");
  return `${yyyy}-${mm}-${dd}`;
}

function buildCalendarDays(monthDate: Date) {
  const start = startOfMonth(monthDate);
  const end = endOfMonth(monthDate);

  const startWeekday = (start.getDay() + 6) % 7; // Monday = 0
  const totalDays = end.getDate();

  const days: { date: Date; inMonth: boolean }[] = [];

  for (let i = 0; i < startWeekday; i++) {
    const d = new Date(start);
    d.setDate(d.getDate() - (startWeekday - i));
    days.push({ date: d, inMonth: false });
  }

  for (let i = 1; i <= totalDays; i++) {
    days.push({ date: new Date(start.getFullYear(), start.getMonth(), i), inMonth: true });
  }

  const remainder = days.length % 7;
  const toFill = remainder === 0 ? 0 : 7 - remainder;
  for (let i = 1; i <= toFill; i++) {
    const d = new Date(end);
    d.setDate(d.getDate() + i);
    days.push({ date: d, inMonth: false });
  }

  return days;
}

export type TiempoLiturgico = {
  nombre: string;
  color: string;
  celebracion: string;
};

type DiaLiturgico = {
  fecha: string;
  celebracion: string;
  tiempo_nombre: string;
  tiempo_color: string;
};

export type CancionResumida = {
  titulo: string;
  slug: string;
};

export default function CalendarioLiturgicoCliente({
  tiempo,
  canciones,
}: {
  tiempo: TiempoLiturgico;
  canciones: CancionResumida[];
}) {
  const [currentMonth, setCurrentMonth] = useState(() => startOfMonth(new Date()));
  const [selectedDate, setSelectedDate] = useState(() => new Date());
  const [diasLiturgicos, setDiasLiturgicos] = useState<Record<string, DiaLiturgico>>({});

  const days = useMemo(() => buildCalendarDays(currentMonth), [currentMonth]);
  const selectedISO = toISODate(selectedDate);

  useEffect(() => {
    const fetchMes = async () => {
      const year = currentMonth.getFullYear();
      const month = currentMonth.getMonth() + 1;
      const res = await fetch(`/api/calendario-mes?year=${year}&month=${month}`, {
        cache: "no-store",
      });
      if (!res.ok) return;
      const data: DiaLiturgico[] = await res.json();
      const map: Record<string, DiaLiturgico> = {};
      for (const item of data) {
        const key = typeof item.fecha === "string" ? item.fecha.split("T")[0] : String(item.fecha);
        map[key] = item;
      }
      setDiasLiturgicos(map);
    };

    fetchMes();
  }, [currentMonth]);

  const celebracionDelDia = diasLiturgicos[selectedISO]?.celebracion || tiempo.celebracion || "Celebracion del dia";
  const tiempoDelDia = diasLiturgicos[selectedISO]?.tiempo_nombre || tiempo.nombre || "Tiempo Liturgico";
  const colorDelDia = diasLiturgicos[selectedISO]?.tiempo_color || tiempo.color || "#16a34a";
  const bannerColorMap: Record<string, string> = {
    Adviento: "#6d28d9",
    Cuaresma: "#7c3aed",
    Navidad: "#dc2626",
    Pascua: "#f97316",
    "Tiempo Ordinario": "#16a34a",
  };
  const bannerColor = bannerColorMap[tiempoDelDia] || colorDelDia || "#16a34a";
  const legendActiveKey =
    tiempoDelDia === "Adviento" || tiempoDelDia === "Cuaresma"
      ? "adviento-cuaresma"
      : tiempoDelDia === "Navidad"
        ? "navidad"
        : tiempoDelDia === "Pascua"
          ? "pascua"
          : "ordinario";

  const eventos = useMemo(() => {
    const lineas = celebracionDelDia
      ? celebracionDelDia.split("\n").map(linea => linea.trim()).filter(Boolean)
      : [];

    const principal = lineas[0] || "Celebracion del dia";
    const memorias = lineas.slice(1);

    const items = [
      {
        titulo: tiempoDelDia,
        detalle: principal,
      },
    ];

    if (memorias.length > 0) {
      items.push({
        titulo: "Memorias",
        detalle: memorias.join("\n"),
      });
    }

    items.push({
      titulo: "Sugerencias pastorales",
      detalle: "Cantos y enfasis recomendados para la celebracion.",
    });

    return items;
  }, [celebracionDelDia, tiempoDelDia]);

  return (
    <main className="bg-white px-4 pb-8 pt-6">
      <div className="mx-auto max-w-7xl space-y-8">
        <header className="text-center space-y-3">
          <h1 className="text-3xl md:text-5xl font-semibold text-slate-900">
            Palabra Diaria - Calendario Liturgico
          </h1>
          <div className="mx-auto h-1 w-56 bg-gradient-to-r from-sky-400 via-cyan-400 to-emerald-300" />
        </header>

        <div className="flex flex-wrap items-center justify-center gap-6 text-sm text-slate-700">
          <div
            className={
              "flex items-center gap-2 rounded-full border px-4 py-2 shadow-sm transition " +
              (legendActiveKey === "ordinario"
                ? "border-emerald-300 bg-emerald-50/90 scale-[1.04] ring-2 ring-emerald-200"
                : "border-slate-200 bg-white/70")
            }
          >
            <span className="h-3 w-3 rounded-sm" style={{ backgroundColor: "#16a34a" }} />
            <span className={legendActiveKey === "ordinario" ? "text-base font-semibold tracking-wide" : "text-sm font-semibold tracking-wide"}>
              Tiempo Ordinario
            </span>
          </div>
          <div
            className={
              "flex items-center gap-2 rounded-full border px-4 py-2 shadow-sm transition " +
              (legendActiveKey === "adviento-cuaresma"
                ? "border-violet-300 bg-violet-50/90 scale-[1.04] ring-2 ring-violet-200"
                : "border-slate-200 bg-white/70")
            }
          >
            <span className="h-3 w-3 rounded-sm" style={{ backgroundColor: "#6d28d9" }} />
            <span className={legendActiveKey === "adviento-cuaresma" ? "text-base font-semibold tracking-wide" : "text-sm font-semibold tracking-wide"}>
              Adviento y Cuaresma
            </span>
          </div>
          <div
            className={
              "flex items-center gap-2 rounded-full border px-4 py-2 shadow-sm transition " +
              (legendActiveKey === "pascua"
                ? "border-orange-300 bg-orange-50/90 scale-[1.04] ring-2 ring-orange-200"
                : "border-slate-200 bg-white/70")
            }
          >
            <span className="h-3 w-3 rounded-sm" style={{ backgroundColor: "#f97316" }} />
            <span className={legendActiveKey === "pascua" ? "text-base font-semibold tracking-wide" : "text-sm font-semibold tracking-wide"}>
              Pascua
            </span>
          </div>
          <div
            className={
              "flex items-center gap-2 rounded-full border px-4 py-2 shadow-sm transition " +
              (legendActiveKey === "navidad"
                ? "border-red-300 bg-red-50/90 scale-[1.04] ring-2 ring-red-200"
                : "border-slate-200 bg-white/70")
            }
          >
            <span className="h-3 w-3 rounded-sm" style={{ backgroundColor: "#dc2626" }} />
            <span className={legendActiveKey === "navidad" ? "text-base font-semibold tracking-wide" : "text-sm font-semibold tracking-wide"}>
              Navidad
            </span>
          </div>
        </div>

        <section className="grid gap-8 lg:grid-cols-[minmax(0,1.1fr)_minmax(0,1fr)]">
          <div className="bg-white rounded-3xl border border-slate-200 shadow-lg">
            <div className="flex items-center justify-between px-6 py-5 border-b border-slate-200">
              <button
                className="text-sm font-semibold text-slate-500 hover:text-slate-800 transition"
                onClick={() => setCurrentMonth(m => addMonths(m, -1))}
              >
                {"<"} {MONTHS[(currentMonth.getMonth() + 11) % 12]}
              </button>
              <div className="text-xl md:text-2xl font-semibold tracking-wide text-slate-900">
                {MONTHS[currentMonth.getMonth()].toUpperCase()} {currentMonth.getFullYear()}
              </div>
              <button
                className="text-sm font-semibold text-slate-500 hover:text-slate-800 transition"
                onClick={() => setCurrentMonth(m => addMonths(m, 1))}
              >
                {MONTHS[(currentMonth.getMonth() + 1) % 12]} {">"}
              </button>
            </div>

            <div className="grid grid-cols-7 border-b border-slate-200 bg-slate-50 text-xs font-semibold text-slate-500">
              {WEEKDAYS.map(day => (
                <div key={day} className="px-3 py-2 text-center">{day}</div>
              ))}
            </div>

            <div className="grid grid-cols-7 text-sm">
              {days.map(({ date, inMonth }) => {
                const iso = toISODate(date);
                const isSelected = iso === selectedISO;
                const isToday = iso === toISODate(new Date());

                return (
                  <button
                    key={iso}
                    onClick={() => setSelectedDate(date)}
                    className={
                      "h-12 md:h-16 border-b border-r border-slate-200 flex items-center justify-center transition relative " +
                      (inMonth ? "text-slate-900" : "text-slate-400") +
                      (isSelected ? " text-slate-900 shadow-inner ring-2 ring-slate-900/10" : " hover:bg-slate-100")
                    }
                    style={isSelected ? { backgroundColor: colorDelDia || "#bae6fd" } : undefined}
                  >
                    <span
                      className={
                        "text-base md:text-lg " +
                        (isSelected ? "font-bold" : isToday ? "font-bold" : "font-medium")
                      }
                    >
                      {date.getDate()}
                    </span>
                    {diasLiturgicos[iso] && !isSelected && (
                      <span
                        className="absolute bottom-2 h-2 w-2 rounded-full"
                        style={{ backgroundColor: diasLiturgicos[iso].tiempo_color }}
                      />
                    )}
                    {isSelected && (
                      <span
                        className="absolute bottom-2 h-2.5 w-2.5 rounded-full"
                        style={{ backgroundColor: colorDelDia || "#0ea5e9" }}
                      />
                    )}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="bg-white rounded-3xl border border-slate-200 shadow-lg p-0 overflow-hidden">
            <div
              className="px-7 py-5 text-white"
              style={{
                background: `linear-gradient(120deg, ${bannerColor} 0%, #0f172a 140%)`,
              }}
            >
              <div className="text-xs uppercase tracking-[0.3em] opacity-80">Tiempo liturgico</div>
              <div className="text-2xl md:text-3xl font-semibold">{tiempoDelDia}</div>
            </div>

            <div className="p-7 space-y-6">
            <div className="flex items-center justify-between text-xs uppercase tracking-widest text-slate-500">
              <span>Eventos para</span>
              <span className="text-base text-slate-800 font-semibold">
                {selectedDate.getDate()} {MONTHS[selectedDate.getMonth()]}
              </span>
            </div>

            <div className="space-y-4">
              {eventos.map((evento, idx) => (
                <div key={idx} className="border-b border-slate-100 pb-4">
                  <div className="flex items-center gap-2">
                    <span className="h-2.5 w-2.5 rounded-full" style={{ backgroundColor: colorDelDia || "#16a34a" }} />
                    <h3 className={idx === 0 ? "text-lg font-semibold text-slate-900" : "text-sm font-semibold text-slate-900"}>
                      {evento.titulo}
                    </h3>
                  </div>
                <p className={idx === 0 ? "mt-2 text-base text-slate-700 whitespace-pre-line" : "mt-2 text-sm text-slate-600 whitespace-pre-line"}>
                  {evento.detalle}
                </p>
                </div>
              ))}
            </div>

            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <h4 className="text-base font-semibold text-slate-900">
                  Canciones recomendadas
                </h4>
                <span className="text-xs text-slate-500">Segun {tiempoDelDia}</span>
              </div>
              <div className="grid gap-3 sm:grid-cols-2">
                {canciones.map(cancion => (
                  <Link
                    key={cancion.slug}
                    href={`/canciones/${cancion.slug}`}
                    className="group rounded-xl border border-slate-200 p-3 hover:border-slate-400 hover:bg-slate-50 transition"
                  >
                    <div className="text-sm font-semibold text-slate-900 group-hover:text-slate-700">
                      {cancion.titulo}
                    </div>
                    <div className="text-xs text-slate-500">Ver letra y acordes</div>
                  </Link>
                ))}
                {canciones.length === 0 && (
                  <div className="text-sm text-slate-500">
                    No hay canciones disponibles para recomendar.
                  </div>
                )}
              </div>
            </div>
            </div>
          </div>
        </section>
      </div>
    </main>
  );
}
