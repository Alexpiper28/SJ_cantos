"use client";

import Link from "next/link";
import Image from "next/image";
import { usePathname } from "next/navigation";
import { useEffect, useState, useRef } from "react";

function navClass(isActive: boolean) {
  if (isActive) {
    return "inline-flex items-center justify-center rounded-full border border-slate-300 bg-slate-900 px-4 py-2 text-center text-white transition hover:bg-slate-700";
  }
  return "inline-flex items-center justify-center rounded-full border border-slate-300 bg-white px-4 py-2 text-center transition hover:border-slate-400 hover:bg-slate-50";
}

interface SiteNavProps {
  adminUsername: string | null;
}

export default function SiteNav({ adminUsername }: SiteNavProps) {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);
  const profileRef = useRef<HTMLDivElement>(null);
  const isCalendario = pathname === "/";
  const isCanciones = pathname.startsWith("/canciones");
  const isRepertorio = pathname.startsWith("/repertorio");
  const isAdmin = pathname.startsWith("/reserva-sjb");

  useEffect(() => {
    setOpen(false);
  }, [pathname]);

  useEffect(() => {
    if (!open) return;

    const originalOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    function onKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") setOpen(false);
    }

    window.addEventListener("keydown", onKeyDown);
    return () => {
      document.body.style.overflow = originalOverflow;
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [open]);

  // Close profile dropdown when clicking outside
  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (profileRef.current && !profileRef.current.contains(event.target as Node)) {
        setProfileOpen(false);
      }
    }

    if (profileOpen) {
      document.addEventListener("mousedown", handleClickOutside);
    }
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
    };
  }, [profileOpen]);

  return (
    <nav className="text-sm font-semibold text-slate-700">
      <div className="hidden flex-wrap items-center gap-2 sm:flex">
        <Link href="/" className={navClass(isCalendario)}>
          Inicio
        </Link>
        <Link href="/canciones" className={navClass(isCanciones)}>
          Lista de canciones
        </Link>
        <Link href="/repertorio" className={navClass(isRepertorio)}>
          Repertorio
        </Link>

        {adminUsername && (
          <div className="relative" ref={profileRef}>
            <button
              type="button"
              onClick={() => setProfileOpen(!profileOpen)}
              className="inline-flex items-center justify-center rounded-full border border-slate-300 bg-white p-2 text-slate-700 transition hover:border-slate-400 hover:bg-slate-50"
              aria-label="Menu de perfil"
            >
              <svg
                xmlns="http://www.w3.org/2000/svg"
                width="20"
                height="20"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                <circle cx="12" cy="8" r="5" />
                <path d="M20 21a8 8 0 0 0-16 0" />
              </svg>
            </button>

            {profileOpen && (
              <div className="absolute right-0 mt-2 w-48 rounded-xl border border-slate-200 bg-white shadow-lg ring-1 ring-black/5 animate-in fade-in zoom-in-95 duration-100">
                <div className="border-b border-slate-100 px-4 py-3">
                  <p className="text-xs text-slate-500">Admin activo</p>
                  <p className="text-sm font-semibold text-slate-800 truncate">{adminUsername}</p>
                </div>
                <div className="py-1">
                  <Link
                    href="/reserva-sjb/archivo"
                    className={`flex items-center gap-2 px-4 py-2.5 text-sm text-slate-700 transition hover:bg-slate-50 ${isAdmin ? "bg-slate-50 font-medium" : ""}`}
                    onClick={() => setProfileOpen(false)}
                  >
                    <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                      <rect width="18" height="18" x="3" y="4" rx="2" ry="2"/>
                      <line x1="16" x2="16" y1="2" y2="6"/>
                      <line x1="8" x2="8" y1="2" y2="6"/>
                      <line x1="3" x2="21" y1="10" y2="10"/>
                    </svg>
                    Panel admin
                  </Link>
                  <form action="/api/admin/logout" method="post">
                    <button
                      type="submit"
                      className="flex w-full items-center gap-2 px-4 py-2.5 text-sm text-rose-600 transition hover:bg-rose-50"
                    >
                      <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                        <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"/>
                        <polyline points="16 17 21 12 16 7"/>
                        <line x1="21" x2="9" y1="12" y2="12"/>
                      </svg>
                      Cerrar sesion
                    </button>
                  </form>
                </div>
              </div>
            )}
          </div>
        )}
      </div>

      <div className="sm:hidden">
        <button
          type="button"
          onClick={() => setOpen(true)}
          className="inline-flex items-center justify-center rounded-full border border-slate-300 bg-white p-2.5 text-slate-700 shadow-sm transition hover:border-slate-400 hover:bg-slate-50"
          aria-label="Abrir menu de navegacion"
        >
          <svg
            xmlns="http://www.w3.org/2000/svg"
            width="20"
            height="20"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <line x1="4" x2="20" y1="6" y2="6" />
            <line x1="4" x2="20" y1="12" y2="12" />
            <line x1="4" x2="20" y1="18" y2="18" />
          </svg>
        </button>
      </div>

      {open ? (
        <div className="fixed inset-0 z-[100] sm:hidden" aria-modal="true" role="dialog">
          <button
            type="button"
            aria-label="Cerrar menu"
            className="absolute inset-0 bg-slate-950/70 cursor-default"
            onClick={() => setOpen(false)}
          />
          <aside className="absolute left-0 top-0 z-[110] h-full w-[85vw] max-w-[320px] border-r border-slate-200 bg-gradient-to-b from-white to-slate-50 text-slate-900 shadow-2xl animate-in slide-in-from-left duration-200">
            <div className="flex h-full flex-col">
              <div className="border-b border-slate-200/60 bg-gradient-to-r from-slate-900 to-slate-800 px-5 py-5">
                <div className="mb-4 flex items-center justify-between">
                  <div>
                    <Image
                      src="/logo/logo-menu.svg"
                      alt="Misa Liturgico App"
                      width={150}
                      height={48}
                      className="mt-2 h-9 w-auto"
                    />
                  </div>
                  <button
                    type="button"
                    onClick={() => setOpen(false)}
                    className="inline-flex items-center justify-center rounded-full border border-slate-500/50 bg-white/10 p-2 text-white transition hover:bg-white/20"
                    aria-label="Cerrar menu"
                  >
                    <svg
                      xmlns="http://www.w3.org/2000/svg"
                      width="18"
                      height="18"
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="2"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    >
                      <line x1="18" x2="6" y1="6" y2="18" />
                      <line x1="6" x2="18" y1="6" y2="18" />
                    </svg>
                  </button>
                </div>
              </div>

              <div className="flex-1 overflow-y-auto px-4 py-4">
                <div className="space-y-1.5">
                  <Link
                    href="/"
                    className={`flex items-center gap-3 rounded-xl px-4 py-3.5 text-sm font-semibold transition-all duration-150 ${
                      isCalendario
                        ? "bg-slate-900 text-white shadow-lg shadow-slate-900/25"
                        : "text-slate-700 hover:bg-slate-100 hover:shadow-sm"
                    }`}
                    onClick={() => setOpen(false)}
                  >
                    <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-slate-100 text-slate-600">
                      <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="m3 9 9-7 9 7v11a2 2 0 0 1-5a2 2 2H2 0 0 1-2-2z"/><polyline points="9 22 9 12 15 12 15 22"/></svg>
                    </span>
                    Inicio
                  </Link>

                  {adminUsername && (
                    <Link
                      href="/reserva-sjb/archivo"
                      className={`flex items-center gap-3 rounded-xl px-4 py-3.5 text-sm font-semibold transition-all duration-150 ${
                        isAdmin
                          ? "bg-slate-900 text-white shadow-lg shadow-slate-900/25"
                          : "text-slate-700 hover:bg-slate-100 hover:shadow-sm"
                      }`}
                      onClick={() => setOpen(false)}
                    >
                      <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-slate-100 text-slate-600">
                        <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><rect width="18" height="18" x="3" y="4" rx="2" ry="2"/><line x1="16" x2="16" y1="2" y2="6"/><line x1="8" x2="8" y1="2" y2="6"/><line x1="3" x2="21" y1="10" y2="10"/></svg>
                      </span>
                      Panel admin
                    </Link>
                  )}

                  <Link
                    href="/canciones"
                    className={`flex items-center gap-3 rounded-xl px-4 py-3.5 text-sm font-semibold transition-all duration-150 ${
                      isCanciones
                        ? "bg-slate-900 text-white shadow-lg shadow-slate-900/25"
                        : "text-slate-700 hover:bg-slate-100 hover:shadow-sm"
                    }`}
                    onClick={() => setOpen(false)}
                  >
                    <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-slate-100 text-slate-600">
                      <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M9 18V5l12-2v13"/><circle cx="6" cy="18" r="3"/><circle cx="18" cy="16" r="3"/></svg>
                    </span>
                    Lista de canciones
                  </Link>
                  <Link
                    href="/repertorio"
                    className={`flex items-center gap-3 rounded-xl px-4 py-3.5 text-sm font-semibold transition-all duration-150 ${
                      isRepertorio
                        ? "bg-slate-900 text-white shadow-lg shadow-slate-900/25"
                        : "text-slate-700 hover:bg-slate-100 hover:shadow-sm"
                    }`}
                    onClick={() => setOpen(false)}
                  >
                    <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-slate-100 text-slate-600">
                      <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M4 19.5v-15A2.5 2.5 0 0 1 6.5 2H20v20H6.5a2.5 2.5 0 0 1 0-5H20"/></svg>
                    </span>
                    Repertorio
                  </Link>
                </div>
              </div>

              {adminUsername && (
                <div className="border-t border-slate-200/60 bg-slate-50 px-4 py-3">
                  <div className="flex items-center gap-3 mb-3">
                    <div className="flex h-9 w-9 items-center justify-center rounded-full bg-slate-800 text-white">
                      <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                        <circle cx="12" cy="8" r="5" />
                        <path d="M20 21a8 8 0 0 0-16 0" />
                      </svg>
                    </div>
                    <div>
                      <p className="text-xs text-slate-500">Admin activo</p>
                      <p className="text-sm font-semibold text-slate-800">{adminUsername}</p>
                    </div>
                  </div>
                  <form action="/api/admin/logout" method="post">
                    <button
                      type="submit"
                      className="flex w-full items-center justify-center gap-2 rounded-xl border border-rose-200 bg-rose-50 px-4 py-2.5 text-sm font-semibold text-rose-600 transition hover:bg-rose-100"
                    >
                      <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                        <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"/>
                        <polyline points="16 17 21 12 16 7"/>
                        <line x1="21" x2="9" y1="12" y2="12"/>
                      </svg>
                      Cerrar sesion
                    </button>
                  </form>
                </div>
              )}

              {!adminUsername && (
                <div className="border-t border-slate-200/60 bg-slate-50 px-4 py-3.5">
                  <p className="text-xs text-slate-500">
                    Navega rapidamente entre calendario, canciones y repertorio.
                  </p>
                </div>
              )}
            </div>
          </aside>
        </div>
      ) : null}
    </nav>
  );
}

