"use client";

import { useMemo, useState } from "react";

type Props = {
  name: string;
  defaultValue?: string;
  label?: string;
  placeholder?: string;
};

function toDirectDriveUrl(value: string) {
  const match = value.match(/drive\.google\.com\/file\/d\/([^/]+)/i);
  if (match && match[1]) {
    return `https://drive.google.com/uc?export=download&id=${match[1]}`;
  }
  return value;
}

export default function AudioUrlInput({
  name,
  defaultValue = "",
  label = "Audio (URL)",
  placeholder = "https://drive.google.com/...",
}: Props) {
  const [value, setValue] = useState(defaultValue);
  const helperText = useMemo(() => {
    if (!value) return "Pega un enlace directo o uno de Google Drive.";
    const direct = toDirectDriveUrl(value);
    return direct !== value ? "Link de Drive detectado: se convertirá automáticamente." : "Link listo.";
  }, [value]);
  const willConvert = Boolean(value) && toDirectDriveUrl(value) !== value;

  return (
    <label className="block min-w-0 space-y-1.5 sm:col-span-2">
      <span className="text-sm font-medium text-slate-700">{label}</span>
      <input
        name={name}
        type="url"
        value={value}
        placeholder={placeholder}
        onChange={event => setValue(event.target.value)}
        onBlur={() => setValue(prev => toDirectDriveUrl(prev.trim()))}
        className="w-full rounded-2xl border border-slate-300 px-3 py-2.5 text-sm outline-none ring-blue-300 focus:ring sm:px-4 sm:py-3"
      />
      <p className="text-xs text-slate-500">{helperText}</p>
      {willConvert ? (
        <p className="text-xs font-semibold text-emerald-600">Link directo generado ✅</p>
      ) : null}
    </label>
  );
}
