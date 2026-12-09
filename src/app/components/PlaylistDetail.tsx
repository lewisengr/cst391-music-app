"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState, type FormEvent } from "react";
import { ApiError } from "@/lib/apiClient";
import {
  deletePlaylist,
  getPlaylist,
  removeTrackFromPlaylist,
  updatePlaylist,
} from "@/lib/playlistApi";
import type { Playlist } from "@/lib/types";

type LoadState =
  | { status: "loading" }
  | { status: "loaded"; playlist: Playlist }
  | { status: "not-found" }
  | { status: "error"; message: string };

// One playlist: its tracks, plus rename, delete and remove-track actions.
export default function PlaylistDetail({ id, isAdmin }: { id: number; isAdmin: boolean }) {
  const router = useRouter();
  const [state, setState] = useState<LoadState>({ status: "loading" });
  const [attempt, setAttempt] = useState(0);

  const [editing, setEditing] = useState(false);
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [busy, setBusy] = useState(false);
  const [actionError, setActionError] = useState<string | null>(null);

  useEffect(() => {
    const controller = new AbortController();
    getPlaylist(id, controller.signal)
      .then((playlist) => {
        if (!controller.signal.aborted) setState({ status: "loaded", playlist });
      })
      .catch((error: unknown) => {
        if (controller.signal.aborted) return;
        if (error instanceof ApiError && error.status === 404) {
          setState({ status: "not-found" });
        } else {
          const message = error instanceof Error ? error.message : "Please try again.";
          setState({ status: "error", message });
        }
      });
    return () => controller.abort();
  }, [id, attempt]);

  function startEditing(playlist: Playlist) {
    setName(playlist.name);
    setDescription(playlist.description ?? "");
    setActionError(null);
    setEditing(true);
  }

  async function handleRename(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (name.trim() === "") {
      setActionError("Please enter a playlist name.");
      return;
    }
    setBusy(true);
    setActionError(null);
    try {
      await updatePlaylist(id, { name, description: description || null });
      setEditing(false);
      setAttempt((value) => value + 1);
    } catch (error) {
      setActionError(error instanceof Error ? error.message : "Unable to save the playlist.");
    } finally {
      setBusy(false);
    }
  }

  async function handleDelete(playlist: Playlist) {
    if (!window.confirm(`Delete the playlist "${playlist.name}"? This cannot be undone.`)) return;
    setBusy(true);
    setActionError(null);
    try {
      await deletePlaylist(id);
      router.push("/playlists");
    } catch (error) {
      setActionError(error instanceof Error ? error.message : "Unable to delete the playlist.");
      setBusy(false);
    }
  }

  async function handleRemoveTrack(trackId: number) {
    setBusy(true);
    setActionError(null);
    try {
      await removeTrackFromPlaylist(id, trackId);
      setAttempt((value) => value + 1);
    } catch (error) {
      setActionError(error instanceof Error ? error.message : "Unable to remove the track.");
    } finally {
      setBusy(false);
    }
  }

  const backLink = (
    <Link href="/playlists" className="d-inline-block mb-3">
      ← Back to {isAdmin ? "All Playlists" : "My Playlists"}
    </Link>
  );

  if (state.status === "loading") {
    return <main className="container py-4">{backLink}<p role="status">Loading playlist…</p></main>;
  }

  if (state.status === "not-found") {
    return (
      <main className="container py-4">
        {backLink}
        <div className="alert alert-warning" role="alert">Playlist not found.</div>
      </main>
    );
  }

  if (state.status === "error") {
    return (
      <main className="container py-4">
        {backLink}
        <div className="alert alert-danger" role="alert">
          <p>Could not load the playlist. {state.message}</p>
          <button
            className="btn btn-outline-danger"
            type="button"
            onClick={() => {
              setState({ status: "loading" });
              setAttempt((value) => value + 1);
            }}
          >
            Try Again
          </button>
        </div>
      </main>
    );
  }

  const { playlist } = state;
  const tracks = playlist.tracks ?? [];

  return (
    <main className="container py-4">
      {backLink}

      {editing ? (
        <form className="card card-body mb-4" onSubmit={handleRename} noValidate>
          <h1 className="h4">Edit Playlist</h1>
          <div className="mb-2">
            <label className="form-label" htmlFor="playlist-name">Name</label>
            <input
              id="playlist-name"
              className="form-control"
              maxLength={100}
              value={name}
              onChange={(event) => setName(event.target.value)}
              required
            />
          </div>
          <div className="mb-3">
            <label className="form-label" htmlFor="playlist-description">
              Description <span className="text-body-secondary">(optional)</span>
            </label>
            <input
              id="playlist-description"
              className="form-control"
              maxLength={500}
              value={description}
              onChange={(event) => setDescription(event.target.value)}
            />
          </div>
          <div className="d-flex gap-2">
            <button className="btn btn-primary" type="submit" disabled={busy}>
              {busy ? "Saving…" : "Save"}
            </button>
            <button
              className="btn btn-outline-secondary"
              type="button"
              disabled={busy}
              onClick={() => {
                setEditing(false);
                setActionError(null);
              }}
            >
              Cancel
            </button>
          </div>
        </form>
      ) : (
        <div className="d-flex flex-wrap justify-content-between align-items-start gap-2 mb-4">
          <div>
            <h1 className="mb-1">{playlist.name}</h1>
            {playlist.description && (
              <p className="text-body-secondary mb-1">{playlist.description}</p>
            )}
            {isAdmin && (
              <p className="small text-body-secondary mb-0">
                Owner: {playlist.ownerName ?? "No owner"}
              </p>
            )}
          </div>
          <div className="d-flex gap-2">
            <button
              className="btn btn-outline-primary"
              type="button"
              disabled={busy}
              onClick={() => startEditing(playlist)}
            >
              Rename
            </button>
            <button
              className="btn btn-outline-danger"
              type="button"
              disabled={busy}
              onClick={() => handleDelete(playlist)}
            >
              Delete Playlist
            </button>
          </div>
        </div>
      )}

      {actionError && (
        <div className="alert alert-danger" role="alert">{actionError}</div>
      )}

      {tracks.length === 0 ? (
        <p className="text-body-secondary">
          This playlist has no tracks yet. Open an album and use “Add to playlist” on a track.
        </p>
      ) : (
        <div className="table-responsive">
          <table className="table table-hover bg-body align-middle">
            <thead>
              <tr>
                <th scope="col">#</th>
                <th scope="col">Track</th>
                <th scope="col">Album</th>
                <th scope="col">Artist</th>
                <th scope="col" className="text-end">
                  <span className="visually-hidden">Actions</span>
                </th>
              </tr>
            </thead>
            <tbody>
              {tracks.map((track) => (
                <tr key={track.trackId}>
                  <td>{track.position}</td>
                  <td>{track.title}</td>
                  <td>
                    <Link href={`/show/${track.albumId}`}>{track.albumTitle}</Link>
                  </td>
                  <td>{track.artist}</td>
                  <td className="text-end">
                    <button
                      className="btn btn-sm btn-outline-danger"
                      type="button"
                      disabled={busy}
                      onClick={() => handleRemoveTrack(track.trackId)}
                      aria-label={`Remove ${track.title} from this playlist`}
                    >
                      Remove
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </main>
  );
}
