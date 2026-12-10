import { getPool } from "@/lib/db";

// Connection check used by /api/db-check: the database time plus one artist,
// which proves both the connection and the albums table work.
export async function checkConnection(): Promise<{
  now: Date;
  artist: string | null;
}> {
  const pool = getPool();
  const time = await pool.query<{ now: Date }>("SELECT now() AS now");
  const album = await pool.query<{ artist: string }>(
    "SELECT artist FROM albums LIMIT 1",
  );
  return { now: time.rows[0].now, artist: album.rows[0]?.artist ?? null };
}
