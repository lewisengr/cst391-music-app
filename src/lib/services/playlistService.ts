import { ConflictError, NotFoundError, ValidationError } from "@/lib/errors";
import { parseId } from "@/lib/http";
import * as playlists from "@/lib/repositories/playlistRepository";
import type { PlaylistData } from "@/lib/repositories/playlistRepository";
import type { Playlist, PlaylistTrack } from "@/lib/types";

// Playlist rules: input validation and turning repository results into
// errors. Ownership and role rules are added in Milestone 5, step 9.

export const NAME_MAX_LENGTH = 100;
export const DESCRIPTION_MAX_LENGTH = 500;

// Checks a create (allowUserId) or update request body.
export function validatePlaylistInput(
  body: unknown,
  { allowUserId }: { allowUserId: boolean },
): PlaylistData {
  if (typeof body !== "object" || body === null || Array.isArray(body)) {
    throw new ValidationError("Request body must be a JSON object");
  }
  const { name, description, userId } = body as Record<string, unknown>;

  if (typeof name !== "string" || name.trim() === "") {
    throw new ValidationError("name is required");
  }
  if (name.trim().length > NAME_MAX_LENGTH) {
    throw new ValidationError(`name must be ${NAME_MAX_LENGTH} characters or fewer`);
  }

  let cleanDescription: string | null = null;
  if (description !== undefined && description !== null) {
    if (typeof description !== "string") {
      throw new ValidationError("description must be a string");
    }
    if (description.trim().length > DESCRIPTION_MAX_LENGTH) {
      throw new ValidationError(
        `description must be ${DESCRIPTION_MAX_LENGTH} characters or fewer`,
      );
    }
    cleanDescription = description.trim() || null;
  }

  let ownerId: number | null = null;
  if (allowUserId && userId !== undefined && userId !== null) {
    ownerId = parseId(userId);
    if (ownerId === null) throw new ValidationError("userId must be a positive integer");
  }

  return { userId: ownerId, name: name.trim(), description: cleanDescription };
}

export function listPlaylists(userId: number | null): Promise<Playlist[]> {
  return playlists.findAll(userId);
}

export async function getPlaylist(id: number): Promise<Playlist> {
  const playlist = await playlists.findById(id);
  if (!playlist) throw new NotFoundError("Playlist not found");

  const tracks = await playlists.findTracks(id);
  return { ...playlist, trackCount: tracks.length, tracks };
}

export async function createPlaylist(body: unknown): Promise<Playlist> {
  const playlist = await playlists.create(validatePlaylistInput(body, { allowUserId: true }));
  return { ...playlist, trackCount: 0, tracks: [] };
}

export async function updatePlaylist(id: number, body: unknown): Promise<Playlist> {
  const { name, description } = validatePlaylistInput(body, { allowUserId: false });
  const playlist = await playlists.update(id, { name, description });
  if (!playlist) throw new NotFoundError("Playlist not found");
  return playlist;
}

export async function deletePlaylist(id: number): Promise<void> {
  if (!(await playlists.remove(id))) throw new NotFoundError("Playlist not found");
}

export async function addTrack(playlistId: number, body: unknown): Promise<PlaylistTrack> {
  if (typeof body !== "object" || body === null || Array.isArray(body)) {
    throw new ValidationError("Request body must be a JSON object");
  }
  const trackId = parseId((body as { trackId?: unknown }).trackId);
  if (trackId === null) {
    throw new ValidationError("trackId is required and must be a positive integer");
  }

  const result = await playlists.addTrack(playlistId, trackId);
  switch (result.status) {
    case "playlist-not-found":
      throw new NotFoundError("Playlist not found");
    case "track-not-found":
      throw new NotFoundError("Track not found");
    case "duplicate":
      throw new ConflictError("Track is already in this playlist");
    case "added":
      return result.entry;
  }
}

export async function removeTrack(playlistId: number, trackId: number): Promise<void> {
  if (await playlists.removeTrack(playlistId, trackId)) return;

  if (!(await playlists.findById(playlistId))) throw new NotFoundError("Playlist not found");
  throw new NotFoundError("Track is not in this playlist");
}
