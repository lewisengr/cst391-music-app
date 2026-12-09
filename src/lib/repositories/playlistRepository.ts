import { getPool } from "@/lib/db";
import type { Playlist, PlaylistTrack } from "@/lib/types";

// All SQL for the playlists and playlist_tracks tables lives here.

interface PlaylistRow {
  id: number;
  user_id: number | null;
  name: string;
  description: string | null;
  created_at: Date;
  updated_at: Date;
  track_count?: number;
  owner_name?: string | null;
}

interface PlaylistTrackRow {
  track_id: number;
  position: number;
  title: string;
  number: number;
  album_id: number;
  album_title: string;
  artist: string;
  added_at: Date;
}

export interface PlaylistData {
  userId: number | null;
  name: string;
  description: string | null;
}

function toPlaylist(row: PlaylistRow): Playlist {
  return {
    id: row.id,
    userId: row.user_id,
    name: row.name,
    description: row.description,
    createdAt: row.created_at.toISOString(),
    updatedAt: row.updated_at.toISOString(),
    ...(row.owner_name === undefined ? {} : { ownerName: row.owner_name }),
    ...(row.track_count === undefined ? {} : { trackCount: row.track_count }),
  };
}

function toPlaylistTrack(row: PlaylistTrackRow): PlaylistTrack {
  return {
    trackId: row.track_id,
    position: row.position,
    title: row.title,
    number: row.number,
    albumId: row.album_id,
    albumTitle: row.album_title,
    artist: row.artist,
    addedAt: row.added_at.toISOString(),
  };
}

const PLAYLIST_COLUMNS =
  "id, user_id, name, description, created_at, updated_at";

const TRACK_SELECT = `
  SELECT pt.track_id, pt.position, pt.added_at,
         t.title, t.number, t.album_id, a.title AS album_title, a.artist
    FROM playlist_tracks pt
    JOIN tracks t ON t.id = pt.track_id
    JOIN albums a ON a.id = t.album_id`;

// All playlists (userId null), or only one owner's, with track counts and owner names.
export async function findAll(userId: number | null): Promise<Playlist[]> {
  const res = await getPool().query<PlaylistRow>(
    `SELECT p.id, p.user_id, p.name, p.description, p.created_at, p.updated_at,
            u.name AS owner_name, COUNT(pt.id)::int AS track_count
       FROM playlists p
       LEFT JOIN users u ON u.id = p.user_id
       LEFT JOIN playlist_tracks pt ON pt.playlist_id = p.id
      WHERE $1::int IS NULL OR p.user_id = $1
      GROUP BY p.id, u.name
      ORDER BY p.created_at, p.id`,
    [userId],
  );
  return res.rows.map(toPlaylist);
}

export async function findById(id: number): Promise<Playlist | null> {
  const res = await getPool().query<PlaylistRow>(
    `SELECT p.id, p.user_id, p.name, p.description, p.created_at, p.updated_at,
            u.name AS owner_name
       FROM playlists p
       LEFT JOIN users u ON u.id = p.user_id
      WHERE p.id = $1`,
    [id],
  );
  return res.rows[0] ? toPlaylist(res.rows[0]) : null;
}

export async function findTracks(playlistId: number): Promise<PlaylistTrack[]> {
  const res = await getPool().query<PlaylistTrackRow>(
    `${TRACK_SELECT} WHERE pt.playlist_id = $1 ORDER BY pt.position`,
    [playlistId],
  );
  return res.rows.map(toPlaylistTrack);
}

export async function create(data: PlaylistData): Promise<Playlist> {
  const res = await getPool().query<PlaylistRow>(
    `INSERT INTO playlists (user_id, name, description)
     VALUES ($1, $2, $3)
     RETURNING ${PLAYLIST_COLUMNS}`,
    [data.userId, data.name, data.description],
  );
  return toPlaylist(res.rows[0]);
}

// Returns null when the playlist does not exist.
export async function update(
  id: number,
  data: Omit<PlaylistData, "userId">,
): Promise<Playlist | null> {
  const res = await getPool().query<PlaylistRow>(
    `UPDATE playlists
        SET name = $2, description = $3, updated_at = now()
      WHERE id = $1
      RETURNING ${PLAYLIST_COLUMNS}`,
    [id, data.name, data.description],
  );
  return res.rows[0] ? toPlaylist(res.rows[0]) : null;
}

// Track entries are removed by ON DELETE CASCADE. Returns false when missing.
export async function remove(id: number): Promise<boolean> {
  const res = await getPool().query("DELETE FROM playlists WHERE id = $1", [
    id,
  ]);
  return res.rowCount !== 0;
}

export type AddTrackResult =
  | { status: "added"; entry: PlaylistTrack }
  | { status: "playlist-not-found" }
  | { status: "track-not-found" }
  | { status: "duplicate" };

// Appends a track to the end of a playlist. The playlist row is locked so two
// requests adding at the same time cannot both take the same position.
export async function addTrack(
  playlistId: number,
  trackId: number,
): Promise<AddTrackResult> {
  const client = await getPool().connect();
  try {
    await client.query("BEGIN");

    const playlist = await client.query(
      "SELECT id FROM playlists WHERE id = $1 FOR UPDATE",
      [playlistId],
    );
    if (playlist.rowCount === 0) {
      await client.query("ROLLBACK");
      return { status: "playlist-not-found" };
    }

    const track = await client.query("SELECT id FROM tracks WHERE id = $1", [
      trackId,
    ]);
    if (track.rowCount === 0) {
      await client.query("ROLLBACK");
      return { status: "track-not-found" };
    }

    const inserted = await client.query<{ id: number }>(
      `INSERT INTO playlist_tracks (playlist_id, track_id, position)
       SELECT $1, $2, COALESCE(MAX(position), 0) + 1
         FROM playlist_tracks
        WHERE playlist_id = $1
       ON CONFLICT (playlist_id, track_id) DO NOTHING
       RETURNING id`,
      [playlistId, trackId],
    );
    if (inserted.rowCount === 0) {
      await client.query("ROLLBACK");
      return { status: "duplicate" };
    }

    await client.query(
      "UPDATE playlists SET updated_at = now() WHERE id = $1",
      [playlistId],
    );
    const entry = await client.query<PlaylistTrackRow>(
      `${TRACK_SELECT} WHERE pt.id = $1`,
      [inserted.rows[0].id],
    );

    await client.query("COMMIT");
    return { status: "added", entry: toPlaylistTrack(entry.rows[0]) };
  } catch (error) {
    await client.query("ROLLBACK");
    throw error;
  } finally {
    client.release();
  }
}

// Returns false when the track is not in the playlist.
export async function removeTrack(
  playlistId: number,
  trackId: number,
): Promise<boolean> {
  const pool = getPool();
  const res = await pool.query(
    "DELETE FROM playlist_tracks WHERE playlist_id = $1 AND track_id = $2",
    [playlistId, trackId],
  );
  if (res.rowCount === 0) return false;

  await pool.query("UPDATE playlists SET updated_at = now() WHERE id = $1", [
    playlistId,
  ]);
  return true;
}
