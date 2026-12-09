"use client";

import Link from "next/link";
import { useId, useState } from "react";
import { addTrackToPlaylist } from "@/lib/playlistApi";
import type { Playlist } from "@/lib/types";

type Message = { kind: "success" | "error"; text: string } | null;

// "Add to playlist" control for one track on the album page. The playlists
// offered are the ones the API returned for this user (all of them for an
// admin), and the API checks ownership again when the track is added.
export default function AddToPlaylist({
  trackId,
  trackTitle,
  playlists,
  showOwners,
}: {
  trackId: number;
  trackTitle: string;
  playlists: Playlist[];
  showOwners: boolean;
}) {
  const selectId = useId();
  const [playlistId, setPlaylistId] = useState("");
  const [adding, setAdding] = useState(false);
  const [message, setMessage] = useState<Message>(null);

  if (playlists.length === 0) {
    return (
      <p className="small text-body-secondary mb-0 mt-2">
        <Link href="/playlists">Create a playlist</Link> to add this track to it.
      </p>
    );
  }

  async function handleAdd() {
    const playlist = playlists.find((item) => String(item.id) === playlistId);
    if (!playlist) {
      setMessage({ kind: "error", text: "Choose a playlist first." });
      return;
    }
    setAdding(true);
    setMessage(null);
    try {
      await addTrackToPlaylist(playlist.id, trackId);
      setMessage({ kind: "success", text: `Added to "${playlist.name}".` });
    } catch (error) {
      // e.g. 409 "Track is already in this playlist"
      setMessage({
        kind: "error",
        text: error instanceof Error ? error.message : "Unable to add the track.",
      });
    } finally {
      setAdding(false);
    }
  }

  return (
    <div className="mt-2">
      <label className="form-label small mb-1" htmlFor={selectId}>
        Add “{trackTitle}” to playlist
      </label>
      <div className="input-group input-group-sm">
        <select
          id={selectId}
          className="form-select"
          value={playlistId}
          onChange={(event) => {
            setPlaylistId(event.target.value);
            setMessage(null);
          }}
        >
          <option value="">Choose a playlist…</option>
          {playlists.map((playlist) => (
            <option key={playlist.id} value={playlist.id}>
              {playlist.name}
              {showOwners ? ` (${playlist.ownerName ?? "No owner"})` : ""}
            </option>
          ))}
        </select>
        <button
          className="btn btn-outline-primary"
          type="button"
          onClick={handleAdd}
          disabled={adding || playlistId === ""}
        >
          {adding ? "Adding…" : "Add"}
        </button>
      </div>
      {message && (
        <p
          className={`small mb-0 mt-1 ${message.kind === "success" ? "text-success" : "text-danger"}`}
          role={message.kind === "error" ? "alert" : "status"}
        >
          {message.text}
        </p>
      )}
    </div>
  );
}
