"use client";

import * as React from "react";

type Props = {
  name: string;
  options: readonly string[];
  defaultSelected?: string[];
  label: string;
  helperText?: string;
};

function normalize(value: string) {
  return value.trim().toLowerCase();
}

export default function CategoriaMultiSelect({
  name,
  options,
  defaultSelected = [],
  label,
  helperText = "Puedes seleccionar varias categorias.",
}: Props) {
  const normalizedDefaults = React.useMemo(
    () => defaultSelected.map((item) => normalize(item)),
    [defaultSelected]
  );

  const [selected, setSelected] = React.useState<string[]>(() => {
    const set = new Set(normalizedDefaults);
    return options.filter((option) => set.has(normalize(option)));
  });

  const toggleOption = (option: string) => {
    setSelected((prev) => {
      const exists = prev.includes(option);
      if (exists) {
        return prev.filter((item) => item !== option);
      }
      return [...prev, option];
    });
  };

  const clearAll = () => setSelected([]);
  const [open, setOpen] = React.useState(false);

  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between gap-2">
        <span className="text-sm font-medium text-slate-700">{label}</span>
        {selected.length > 0 ? (
          <button
            type="button"
            onClick={clearAll}
            className="text-xs font-semibold text-slate-500 transition hover:text-slate-700"
          >
            Limpiar
          </button>
        ) : null}
      </div>

      <div className="relative">
        <button
          type="button"
          onClick={() => setOpen((prev) => !prev)}
          className="flex w-full min-w-0 items-center justify-between gap-2 rounded-xl border border-slate-300 bg-white px-4 py-3 text-sm text-slate-700 outline-none ring-blue-300 transition hover:border-slate-400 focus:ring"
          aria-expanded={open}
        >
          <span className="min-w-0 flex-1 truncate">
            {selected.length > 0 ? selected.join(", ") : helperText}
          </span>
          <span className="flex items-center gap-2 text-xs text-slate-500">
            {selected.length > 0 ? `${selected.length} selec.` : "Seleccionar"}
            <svg className={"h-4 w-4 transition " + (open ? "rotate-180" : "")} fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
            </svg>
          </span>
        </button>

        {open ? (
          <div className="absolute z-20 mt-2 w-full rounded-xl border border-slate-200 bg-white p-2 shadow-lg">
            <ul className="max-h-56 overflow-auto">
              {options.map((option) => {
                const active = selected.includes(option);
                return (
                  <li key={option}>
                    <button
                      type="button"
                      onClick={() => toggleOption(option)}
                      className="flex w-full items-center justify-between rounded-lg px-3 py-2 text-sm text-slate-700 transition hover:bg-slate-50"
                    >
                      <span>{option}</span>
                      <span
                        className={
                          "flex h-5 w-5 items-center justify-center rounded-md border text-xs font-bold " +
                          (active ? "border-blue-600 bg-blue-600 text-white" : "border-slate-300 text-transparent")
                        }
                      >
                        ×
                      </span>
                    </button>
                  </li>
                );
              })}
            </ul>
          </div>
        ) : null}
      </div>

      {selected.map((option) => (
        <input key={option} type="hidden" name={name} value={option} />
      ))}
    </div>
  );
}
