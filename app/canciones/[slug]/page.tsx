import { pool } from "@/lib/db";
import CancionCliente from "./CancionCliente";

type CancionRow = {
  titulo: string;
  autor: string | null;
  instrumento: string | null;
  letra: string;
  tono_original: string | null;
  audio_url: string | null;
  letra_tiempos: string | null;
};

export default async function Page({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;

  const { rows } = await pool.query<CancionRow>(
    "SELECT * FROM canciones WHERE slug = $1",
    [slug]
  );

  if (!rows || rows.length === 0) {
    return <div className="p-6">Canción no encontrada</div>;
  }

  return <CancionCliente cancion={rows[0]} />;
}
