import {
  ConflictError,
  NotFoundError,
  UnauthorizedError,
  ValidationError,
} from "@/lib/errors";
import { parseId } from "@/lib/http";
import * as playlists from "@/lib/repositories/playlistRepository";
import { requireSignedIn } from "@/lib/services/authorization";
import type { Actor, Playlist, PlaylistTrack } from "@/lib/types";

// Playlist rules:
//   guest -> 401 on every action
//   user  -> only their own playlists; someone else's playlist is a 404,
//            so a user cannot even tell that it exists
//   admin -> every playlist (with owner names)
// New playlists always belong to the signed-in user; the owner is never
// taken from the request.

export const NAME_MAX_LENGTH = 100;
export const DESCRIPTION_MAX_LENGTH = 500;

export async function listPlaylists(actor: Actor): Promise<Playlist[]> {
  const signedIn = requireSignedIn(actor);
  if (signedIn.role === "admin") return playlists.findAll(null);
  return playlists.findAll(ownerId(signedIn));
}

export async function getPlaylist(actor: Actor, id: number): Promise<Playlist> {
  const playlist = await findAccessible(actor, id);
  const tracks = await playlists.findTracks(id);
  return { ...playlist, trackCount: tracks.length, tracks };
}

export async function createPlaylist(
  actor: Actor,
  body: unknown,
): Promise<Playlist> {
  const userId = ownerId(requireSignedIn(actor));
  const playlist = await playlists.create({
    userId,
    ...validatePlaylistInput(body),
  });
  return { ...playlist, trackCount: 0, tracks: [] };
}

export async function updatePlaylist(
  actor: Actor,
  id: number,
  body: unknown,
): Promise<Playlist> {
  await findAccessible(actor, id);
  const playlist = await playlists.update(id, validatePlaylistInput(body));
  if (!playlist) throw new NotFoundError("Playlist not found");
  return playlist;
}

export async function deletePlaylist(actor: Actor, id: number): Promise<void> {
  await findAccessible(actor, id);
  if (!(await playlists.remove(id)))
    throw new NotFoundError("Playlist not found");
}

export async function addTrack(
  actor: Actor,
  playlistId: number,
  body: unknown,
): Promise<PlaylistTrack> {
  await findAccessible(actor, playlistId);

  if (typeof body !== "object" || body === null || Array.isArray(body)) {
    throw new ValidationError("Request body must be a JSON object");
  }
  const trackId = parseId((body as { trackId?: unknown }).trackId);
  if (trackId === null) {
    throw new ValidationError(
      "trackId is required and must be a positive integer",
    );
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

export async function removeTrack(
  actor: Actor,
  playlistId: number,
  trackId: number,
): Promise<void> {
  await findAccessible(actor, playlistId);
  if (!(await playlists.removeTrack(playlistId, trackId)))
    throw new NotFoundError("Track is not in this playlist");
}

// Checks a create or update request body. Any userId in the body is ignored.
export function validatePlaylistInput(body: unknown): {
  name: string;
  description: string | null;
} {
  if (typeof body !== "object" || body === null || Array.isArray(body)) {
    throw new ValidationError("Request body must be a JSON object");
  }
  const { name, description } = body as Record<string, unknown>;

  if (typeof name !== "string" || name.trim() === "") {
    throw new ValidationError("name is required");
  }
  if (name.trim().length > NAME_MAX_LENGTH) {
    throw new ValidationError(
      `name must be ${NAME_MAX_LENGTH} characters or fewer`,
    );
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

  return { name: name.trim(), description: cleanDescription };
}

// The signed-in user's id in our users table.
function ownerId(actor: NonNullable<Actor>): number {
  if (actor.userId === null) {
    throw new UnauthorizedError("Please sign out and sign in again");
  }
  return actor.userId;
}

// Loads a playlist the actor may use. Admins may use any playlist; users only
// their own. Anything else is reported as missing (404), not forbidden.
async function findAccessible(actor: Actor, id: number): Promise<Playlist> {
  const signedIn = requireSignedIn(actor);
  const playlist = await playlists.findById(id);
  if (
    !playlist ||
    (signedIn.role !== "admin" && playlist.userId !== ownerId(signedIn))
  ) {
    throw new NotFoundError("Playlist not found");
  }
  return playlist;
}
