import { NextRequest, NextResponse } from "next/server";
import { getActor } from "@/lib/auth";
import { jsonError, parseId, toErrorResponse } from "@/lib/http";
import * as albumService from "@/lib/services/albumService";

type Context = { params: Promise<{ slug: string }> };

// GET /api/albums/:artist  -> albums by that artist (public)
export async function GET(_request: NextRequest, context: Context) {
  const { slug: artist } = await context.params;
  try {
    return NextResponse.json(await albumService.getAlbumsByArtist(artist));
  } catch (error) {
    return toErrorResponse(
      error,
      "Failed to fetch albums by artist",
      `GET /api/albums/${artist}`,
    );
  }
}

// DELETE /api/albums/:id  (admin)
export async function DELETE(_request: NextRequest, context: Context) {
  const { slug } = await context.params;
  const id = parseId(slug);
  if (id === null) return jsonError(400, "Invalid album ID");

  try {
    await albumService.deleteAlbum(await getActor(), id);
    return NextResponse.json({ message: `Album ${id} deleted` });
  } catch (error) {
    return toErrorResponse(
      error,
      "Failed to delete album",
      `DELETE /api/albums/${id}`,
    );
  }
}
