import { notFound } from "next/navigation";
import { Suspense } from "react";
import { requirePageUser } from "@/lib/auth";
import { parseId } from "@/lib/http";
import PlaylistDetail from "../../components/PlaylistDetail";

// Guests are sent to sign in. Whether this user may see this playlist is
// decided by the API (someone else's playlist comes back as "not found").
async function PlaylistDetailWithId({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const session = await requirePageUser(`/playlists/${id}`);
  const playlistId = parseId(id);
  if (playlistId === null) notFound();
  return (
    <PlaylistDetail key={id} id={playlistId} isAdmin={session.user?.role === "admin"} />
  );
}

export default function PlaylistDetailPage({ params }: { params: Promise<{ id: string }> }) {
  return (
    <Suspense fallback={<p className="container py-4" role="status">Loading playlist…</p>}>
      <PlaylistDetailWithId params={params} />
    </Suspense>
  );
}
