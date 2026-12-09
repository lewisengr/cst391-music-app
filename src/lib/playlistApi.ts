import { del, get, post, put } from "@/lib/apiClient";
import type { Playlist, PlaylistTrack } from "@/lib/types";

// Browser-side calls to the playlist API. The server decides who owns what
// from the session cookie, so no user id is ever sent from here.

export type PlaylistInput = { name: string; description?: string | null };

export function listPlaylists(signal?: AbortSignal) {
  return get<Playlist[]>("/playlists", signal);
}

export function getPlaylist(id: number, signal?: AbortSignal) {
  return get<Playlist>(`/playlists/${id}`, signal);
}

export function createPlaylist(input: PlaylistInput) {
  return post<Playlist>("/playlists", input);
}

export function updatePlaylist(id: number, input: PlaylistInput) {
  return put<Playlist>(`/playlists/${id}`, input);
}

export function deletePlaylist(id: number) {
  return del<void>(`/playlists/${id}`);
}

export function addTrackToPlaylist(playlistId: number, trackId: number) {
  return post<PlaylistTrack>(`/playlists/${playlistId}/tracks`, { trackId });
}

export function removeTrackFromPlaylist(playlistId: number, trackId: number) {
  return del<void>(`/playlists/${playlistId}/tracks/${trackId}`);
}
