"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import Link from "next/link";

type Kind = "success" | "warning" | "error";

type Notice = {
  kind: Kind;
  message: string;
  slug?: string;
};

export default function AdminFlashNotice() {
  const searchParams = useSearchParams();
  const router = useRouter();
  const [notice, setNotice] = useState<Notice | null>(null);
  const lastKeyRef = useRef<string | null>(null);

  const resolved = useMemo<Notice | null>(() => {
    const ok = searchParams.get("ok") === "1";
    const deleted = searchParams.get("deleted") === "1";
    const error = searchParams.get("error");
    const slug = searchParams.get("slug") ?? undefined;
    const action = searchParams.get("action") ?? "";

    if (ok) {
      const message =
        action === "updated"
          ? "Cancion actualizada correctamente."
          : "Cancion guardada correctamente.";
      return { kind: "success", message, slug };
    }

    if (deleted) {
      return {
        kind: "warning",
        message: `Cancion eliminada correctamente${slug ? `: ${slug}` : "."}`,
        slug,
      };
    }

    if (error) {
      const message =
        error === "campos"
          ? "Completa al menos titulo y letra."
          : error === "slug"
            ? "No se pudo generar un slug valido."
            : error === "db"
              ? "No se pudo completar la operacion en la base de datos."
              : error === "permiso"
                ? "No tienes permiso para realizar esta accion."
                : "Ocurrio un error.";
      return { kind: "error", message };
    }

    return null;
  }, [searchParams]);

  const resolvedKey = useMemo(() => {
    if (!resolved) return null;
    const parts = [resolved.kind, resolved.message, resolved.slug ?? ""];
    return parts.join("|");
  }, [resolved]);

  useEffect(() => {
    if (!resolved || !resolvedKey) return;
    if (lastKeyRef.current === resolvedKey) return;

    lastKeyRef.current = resolvedKey;
    setNotice(resolved);

    const params = new URLSearchParams(searchParams.toString());
    params.delete("ok");
    params.delete("action");
    params.delete("slug");
    params.delete("deleted");
    params.delete("error");
    const qs = params.toString();
    const target = qs ? `/reserva-sjb/archivo?${qs}` : "/reserva-sjb/archivo";
    router.replace(target);
    if (typeof window !== "undefined") {
      window.history.replaceState({}, "", target);
    }
  }, [resolved, resolvedKey, router, searchParams]);

  useEffect(() => {
    if (!notice) return;
    const timer = window.setTimeout(() => setNotice(null), 3200);
    return () => window.clearTimeout(timer);
  }, [notice]);

  if (!notice) return null;

  const tone =
    notice.kind === "success"
      ? "border-emerald-200 bg-emerald-50 text-emerald-800"
      : notice.kind === "warning"
        ? "border-amber-200 bg-amber-50 text-amber-800"
        : "border-rose-200 bg-rose-50 text-rose-700";

  return (
    <div className="fixed left-1/2 top-[4.5rem] z-50 w-[min(92vw,32rem)] -translate-x-1/2 rounded-2xl border px-4 py-3 text-sm font-semibold shadow-lg print:hidden">
      <div className={tone + " rounded-xl px-3 py-2"}>
        {notice.message}{" "}
        {notice.slug && notice.kind === "success" ? (
          <Link className="underline" href={"/canciones/" + notice.slug}>
            Ver cancion
          </Link>
        ) : null}
      </div>
    </div>
  );
}
