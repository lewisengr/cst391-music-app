"use client";

import Link from "next/link";
import { useEffect, useState, type FormEvent } from "react";
import { createPlaylist, listPlaylists } from "@/lib/playlistApi";
import type { Playlist } from "@/lib/types";

type LoadState =
  | { status: "loading" }
  | { status: "loaded"; playlists: Playlist[] }
  | { status: "error"; message: string };

// The playlists page: lists the playlists the API returns for this user
// (their own, or every playlist for an admin) and creates new ones.
export default function PlaylistManager({ isAdmin }: { isAdmin: boolean }) {
  const [state, setState] = useState<LoadState>({ status: "loading" });
  const [attempt, setAttempt] = useState(0);

  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  useEffect(() => {
    const controller = new AbortController();
    listPlaylists(controller.signal)
      .then((playlists) => {
        if (!controller.signal.aborted) setState({ status: "loaded", playlists });
      })
      .catch((error: unknown) => {
        if (!controller.signal.aborted) {
          const message = error instanceof Error ? error.message : "Please try again.";
          setState({ status: "error", message });
        }
      });
    return () => controller.abort();
  }, [attempt]);

  async function handleCreate(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (name.trim() === "") {
      setFormError("Please enter a playlist name.");
      return;
    }
    setSaving(true);
    setFormError(null);
    try {
      await createPlaylist({ name, description: description || null });
      setAttempt((value) => value + 1); // reload so owner names and counts are current
      setName("");
      setDescription("");
    } catch (error) {
      setFormError(error instanceof Error ? error.message : "Unable to create the playlist.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <main className="container py-4">
      <h1 className="mb-1">{isAdmin ? "All Playlists" : "My Playlists"}</h1>
      <p className="text-body-secondary mb-4">
        {isAdmin
          ? "As an admin you can see and manage every user's playlists."
          : "Create playlists and add tracks to them from any album page."}
      </p>

      <form className="card card-body mb-4" onSubmit={handleCreate} noValidate>
        <h2 className="h5">New Playlist</h2>
        <div className="row g-2 align-items-end">
          <div className="col-md-4">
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
          <div className="col-md-6">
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
          <div className="col-md-2 d-grid">
            <button className="btn btn-primary" type="submit" disabled={saving}>
              {saving ? "Creating…" : "Create"}
            </button>
          </div>
        </div>
        {formError && (
          <div className="alert alert-danger mt-3 mb-0" role="alert">{formError}</div>
        )}
      </form>

      {state.status === "loading" && <p role="status">Loading playlists…</p>}

      {state.status === "error" && (
        <div className="alert alert-danger" role="alert">
          <p>Could not load playlists. {state.message}</p>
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
      )}

      {state.status === "loaded" && state.playlists.length === 0 && (
        <p className="text-body-secondary">
          {isAdmin ? "There are no playlists yet." : "You have no playlists yet. Create one above."}
        </p>
      )}

      {state.status === "loaded" && state.playlists.length > 0 && (
        <div className="table-responsive">
          <table className="table table-hover bg-body align-middle">
            <thead>
              <tr>
                <th scope="col">Name</th>
                <th scope="col">Description</th>
                {isAdmin && <th scope="col">Owner</th>}
                <th scope="col" className="text-end">Tracks</th>
              </tr>
            </thead>
            <tbody>
              {state.playlists.map((playlist) => (
                <tr key={playlist.id}>
                  <td>
                    <Link href={`/playlists/${playlist.id}`}>{playlist.name}</Link>
                  </td>
                  <td className="text-body-secondary">{playlist.description ?? ""}</td>
                  {isAdmin && (
                    <td>{playlist.ownerName ?? <span className="text-body-secondary">No owner</span>}</td>
                  )}
                  <td className="text-end">{playlist.trackCount ?? 0}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </main>
  );
}
