import { Suspense } from "react";
import { requirePageAdmin } from "@/lib/auth";
import EditAlbum from "../components/EditAlbum";

async function NewAlbum() {
  await requirePageAdmin("/new");
  return <EditAlbum />;
}

export default function NewAlbumPage() {
  return (
    <Suspense fallback={<p className="container py-4" role="status">Loading…</p>}>
      <NewAlbum />
    </Suspense>
  );
}
