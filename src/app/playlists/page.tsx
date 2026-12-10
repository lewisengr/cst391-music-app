import { Suspense } from "react";
import { requirePageUser } from "@/lib/auth";
import PlaylistManager from "../components/PlaylistManager";

// Guests are sent to sign in
async function Playlists() {
  const session = await requirePageUser("/playlists");
  return <PlaylistManager isAdmin={session.user?.role === "admin"} />;
}

export default function PlaylistsPage() {
  return (
    <Suspense fallback={<p className="container py-4" role="status">Loading…</p>}>
      <Playlists />
    </Suspense>
  );
}
