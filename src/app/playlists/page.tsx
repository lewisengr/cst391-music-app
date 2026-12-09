import { Suspense } from "react";
import { requirePageUser } from "@/lib/auth";
import PlaylistManager from "../components/PlaylistManager";

// Guests are sent to sign in. The API enforces the same rules, so this
// redirect is only for a better experience, not the security check.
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
