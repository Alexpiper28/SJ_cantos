"use client";

import { type ReactNode } from "react";
import { useRouter } from "next/navigation";
import { ADMIN_LOGIN_PATH } from "@/lib/adminPaths";

export default function HiddenAdminTrigger({ children }: { children: ReactNode }) {
  const router = useRouter();

  function handleDoubleClick() {
    document.cookie = "admin_entry=1; Path=/; Max-Age=300; SameSite=Lax";
    router.push(ADMIN_LOGIN_PATH);
  }

  return (
    <button
      type="button"
      onDoubleClick={handleDoubleClick}
      className="cursor-default"
      aria-label="Acceso oculto admin"
    >
      {children}
    </button>
  );
}
