import { NotFoundError, ValidationError } from "@/lib/errors";
import * as albums from "@/lib/repositories/albumRepository";
import type { AlbumInput } from "@/lib/repositories/albumRepository";
import { requireAdmin, requireSignedIn } from "@/lib/services/authorization";
import type { Actor, Album, Track } from "@/lib/types";

export function listAlbums(): Promise<Album[]> {
  return albums.findAll();
}

export async function getAlbum(actor: Actor, id: number): Promise<Album> {
  requireSignedIn(actor);
  const album = await albums.findById(id);
  if (!album) throw new NotFoundError("Album not found");
  return album;
}

export function getAlbumsByArtist(artist: string): Promise<Album[]> {
  return albums.findByArtist(artist);
}

export function searchAlbums(
  by: "artist" | "description",
  term: string,
): Promise<Album[]> {
  return by === "artist"
    ? albums.searchByArtist(term)
    : albums.searchByDescription(term);
}

export function listArtists(): Promise<string[]> {
  return albums.listArtists();
}

export async function createAlbum(
  actor: Actor,
  body: unknown,
): Promise<number> {
  requireAdmin(actor);
  return albums.create(validateAlbumInput(body));
}

export async function updateAlbum(
  actor: Actor,
  id: number | null,
  body: unknown,
): Promise<void> {
  requireAdmin(actor);
  if (id === null) throw new ValidationError("Missing albumId for update");
  if (!(await albums.update(id, validateAlbumInput(body)))) {
    throw new NotFoundError("Album not found");
  }
}

export async function deleteAlbum(actor: Actor, id: number): Promise<void> {
  requireAdmin(actor);
  if (!(await albums.remove(id))) throw new NotFoundError("Album not found");
}

function optionalText(value: unknown, field: string): string | null {
  if (value === undefined || value === null) return null;
  if (typeof value !== "string")
    throw new ValidationError(`${field} must be a string`);
  return value.trim() || null;
}

function positiveInt(
  value: unknown,
  field: string,
  max = Number.MAX_SAFE_INTEGER,
): number {
  const n =
    typeof value === "string" && value.trim() !== "" ? Number(value) : value;
  if (typeof n !== "number" || !Number.isInteger(n) || n < 1 || n > max) {
    throw new ValidationError(
      `${field} must be a whole number between 1 and ${max}`,
    );
  }
  return n;
}

function parseTracks(value: unknown): Track[] {
  if (value === undefined || value === null) return [];
  if (!Array.isArray(value))
    throw new ValidationError("tracks must be an array");

  return value.map((raw, i) => {
    const t = (raw ?? {}) as Record<string, unknown>;
    const title = optionalText(t.title, `tracks[${i}].title`);
    if (!title) throw new ValidationError(`tracks[${i}].title is required`);
    return {
      id:
        t.id === undefined || t.id === null
          ? undefined
          : positiveInt(t.id, `tracks[${i}].id`),
      title,
      number: positiveInt(t.number, `tracks[${i}].number`),
      lyrics: optionalText(t.lyrics, `tracks[${i}].lyrics`),
      video: optionalText(t.video, `tracks[${i}].video`),
    };
  });
}

// Checks a create/update request body and returns clean album data.
export function validateAlbumInput(body: unknown): AlbumInput {
  if (typeof body !== "object" || body === null || Array.isArray(body)) {
    throw new ValidationError("Request body must be a JSON object");
  }
  const b = body as Record<string, unknown>;

  const title = optionalText(b.title, "title");
  const artist = optionalText(b.artist, "artist");
  if (!title || !artist)
    throw new ValidationError("title and artist are required");

  return {
    title,
    artist,
    year: positiveInt(b.year, "year", 9999),
    description: optionalText(b.description, "description"),
    image: optionalText(b.image, "image"),
    tracks: parseTracks(b.tracks),
  };
}
