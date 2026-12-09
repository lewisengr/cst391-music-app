"use client";

import Image from "next/image";
import Link from "next/link";
import { useSession } from "next-auth/react";
import { del } from "@/lib/apiClient";
import type { Album } from "@/lib/types";

interface AlbumCardProps {
  album: Album;
  onDeleted?: (id: number) => void;
}

export default function AlbumCard({ album, onDeleted }: AlbumCardProps) {
  const { data: session } = useSession();
  const isAdmin = session?.user?.role === "admin";
  const cover = album.image?.trim();
  const hasCover = cover && (/^https?:\/\/[^\s/]+/i.test(cover) || /^\/(?!\/)/.test(cover));

  async function deleteAlbum() {
    if (!confirm(`Delete "${album.title}"?`)) return;
    try {
      await del(`/albums/${album.id}`);
      onDeleted?.(album.id);
    } catch (error) {
      alert(error instanceof Error ? error.message : "Unable to delete the album.");
    }
  }

  return (
    <article className="card h-100 overflow-hidden shadow-sm">
      {hasCover && (
        <Image
          src={cover}
          alt={`${album.title} album cover`}
          className="card-img-top album-cover"
          width={320}
          height={320}
          unoptimized
        />
      )}
      <div className="card-body d-flex flex-column">
        <h2 className="h5 card-title">{album.title}</h2>
        <p className="text-body-secondary mb-2">{album.artist} · {album.year}</p>
        {album.description && <p className="card-text">{album.description}</p>}
        {session && (
          <div className="d-flex gap-2 mt-auto pt-2">
            <Link href={`/show/${album.id}`} className="btn btn-primary" aria-label={`View ${album.title}`}>View</Link>
            {isAdmin && (
              <>
                <Link href={`/edit/${album.id}`} className="btn btn-outline-secondary" aria-label={`Edit ${album.title}`}>Edit</Link>
                <button type="button" className="btn btn-outline-danger" onClick={deleteAlbum} aria-label={`Delete ${album.title}`}>Delete</button>
              </>
            )}
          </div>
        )}
      </div>
    </article>
  );
}
