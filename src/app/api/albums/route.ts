import { NextRequest, NextResponse } from "next/server";
import { getActor } from "@/lib/auth";
import { jsonError, parseId, readJsonBody, toErrorResponse } from "@/lib/http";
import * as albumService from "@/lib/services/albumService";

// GET /api/albums            -> all albums (public)
// GET /api/albums?albumId=1  -> one album, as a one-item array (signed in)
export async function GET(request: NextRequest) {
  const albumIdParam = request.nextUrl.searchParams.get("albumId");

  try {
    if (albumIdParam === null) {
      return NextResponse.json(await albumService.listAlbums());
    }
    const id = parseId(albumIdParam);
    if (id === null) return jsonError(400, "Invalid albumId parameter");

    const album = await albumService.getAlbum(await getActor(), id);
    return NextResponse.json([album]);
  } catch (error) {
    return toErrorResponse(error, "Failed to fetch albums", "GET /api/albums");
  }
}

// POST /api/albums  { title, artist, year, description?, image?, tracks? } (admin)
export async function POST(request: NextRequest) {
  try {
    const id = await albumService.createAlbum(
      await getActor(),
      await readJsonBody(request),
    );
    return NextResponse.json({ id }, { status: 201 });
  } catch (error) {
    return toErrorResponse(error, "Error creating album", "POST /api/albums");
  }
}

// PUT /api/albums  { albumId, title, artist, year, ... } (admin)
export async function PUT(request: NextRequest) {
  try {
    const body = await readJsonBody(request);
    const id = parseId((body as { albumId?: unknown } | undefined)?.albumId);
    await albumService.updateAlbum(await getActor(), id, body);
    return NextResponse.json({ message: "Album updated successfully" });
  } catch (error) {
    return toErrorResponse(error, "Error updating album", "PUT /api/albums");
  }
}
