import { getPool } from "@/lib/db";
import type { Album, Track } from "@/lib/types";

interface AlbumRow {
  id: number;
  title: string;
  artist: string;
  year: number;
  image: string | null;
  description: string | null;
}

interface TrackRow {
  id: number;
  album_id: number;
  number: number;
  title: string;
  lyrics: string | null;
  video_url: string | null;
}

export interface AlbumInput {
  title: string;
  artist: string;
  year: number;
  description: string | null;
  image: string | null;
  tracks: Track[];
}

// Loads the tracks for a set of albums with one query and attaches them.
async function withTracks(albums: AlbumRow[]): Promise<Album[]> {
  if (albums.length === 0) return [];

  const tracksRes = await getPool().query<TrackRow>(
    "SELECT * FROM tracks WHERE album_id = ANY($1) ORDER BY number",
    [albums.map((a) => a.id)],
  );

  const tracksByAlbum = new Map<number, Track[]>();
  for (const t of tracksRes.rows) {
    const list = tracksByAlbum.get(t.album_id) ?? [];
    list.push({
      id: t.id,
      number: t.number,
      title: t.title,
      lyrics: t.lyrics,
      video: t.video_url,
    });
    tracksByAlbum.set(t.album_id, list);
  }

  return albums.map((a) => ({
    id: a.id,
    title: a.title,
    artist: a.artist,
    year: a.year,
    image: a.image,
    description: a.description,
    tracks: tracksByAlbum.get(a.id) ?? [],
  }));
}

async function findWhere(where: string, params: unknown[]): Promise<Album[]> {
  const res = await getPool().query<AlbumRow>(
    `SELECT * FROM albums ${where}`,
    params,
  );
  return withTracks(res.rows);
}

export function findAll() {
  return findWhere("", []);
}

export async function findById(id: number): Promise<Album | null> {
  const [album] = await findWhere("WHERE id = $1", [id]);
  return album ?? null;
}

export function findByArtist(artist: string) {
  return findWhere("WHERE LOWER(artist) = LOWER($1)", [artist]);
}

export function searchByArtist(term: string) {
  return findWhere("WHERE artist ILIKE $1", [`%${term}%`]);
}

export function searchByDescription(term: string) {
  return findWhere("WHERE description ILIKE $1", [`%${term}%`]);
}

export async function listArtists(): Promise<string[]> {
  const res = await getPool().query<{ artist: string }>(
    "SELECT DISTINCT artist FROM albums ORDER BY artist",
  );
  return res.rows.map((r) => r.artist);
}

// Inserts the album and its tracks in one transaction, returns the new id
export async function create(album: AlbumInput): Promise<number> {
  const client = await getPool().connect();
  try {
    await client.query("BEGIN");
    const res = await client.query<{ id: number }>(
      `INSERT INTO albums (title, artist, description, year, image)
       VALUES ($1, $2, $3, $4, $5) RETURNING id`,
      [album.title, album.artist, album.description, album.year, album.image],
    );
    const albumId = res.rows[0].id;

    for (const t of album.tracks) {
      await client.query(
        `INSERT INTO tracks (album_id, title, number, lyrics, video_url)
         VALUES ($1, $2, $3, $4, $5)`,
        [albumId, t.title, t.number, t.lyrics ?? null, t.video ?? null],
      );
    }

    await client.query("COMMIT");
    return albumId;
  } catch (error) {
    await client.query("ROLLBACK");
    throw error;
  } finally {
    client.release();
  }
}

// Updates the album and its existing tracks in one transaction.
// Returns false when the album does not exist.
export async function update(id: number, album: AlbumInput): Promise<boolean> {
  const client = await getPool().connect();
  try {
    await client.query("BEGIN");
    const res = await client.query(
      `UPDATE albums SET title = $1, artist = $2, description = $3, year = $4, image = $5
        WHERE id = $6`,
      [
        album.title,
        album.artist,
        album.description,
        album.year,
        album.image,
        id,
      ],
    );
    if (res.rowCount === 0) {
      await client.query("ROLLBACK");
      return false;
    }

    for (const t of album.tracks) {
      if (t.id == null) continue;
      await client.query(
        `UPDATE tracks SET number = $1, title = $2, lyrics = $3, video_url = $4
          WHERE id = $5 AND album_id = $6`,
        [t.number, t.title, t.lyrics ?? null, t.video ?? null, t.id, id],
      );
    }

    await client.query("COMMIT");
    return true;
  } catch (error) {
    await client.query("ROLLBACK");
    throw error;
  } finally {
    client.release();
  }
}

// Returns false when the album does not exist.
export async function remove(id: number): Promise<boolean> {
  const res = await getPool().query("DELETE FROM albums WHERE id = $1", [id]);
  return res.rowCount !== 0;
}
