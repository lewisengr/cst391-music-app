import { NextRequest, NextResponse } from "next/server";
import { getActor } from "@/lib/auth";
import { readJsonBody, toErrorResponse } from "@/lib/http";
import * as playlistService from "@/lib/services/playlistService";

// GET /api/playlists
// user: their own playlists; admin: every playlist, with owner names
export async function GET() {
  try {
    return NextResponse.json(
      await playlistService.listPlaylists(await getActor()),
    );
  } catch (error) {
    return toErrorResponse(
      error,
      "Failed to fetch playlists",
      "GET /api/playlists",
    );
  }
}

// POST /api/playlists  { name, description? }
// The signed-in user always becomes the owner.
export async function POST(request: NextRequest) {
  try {
    const playlist = await playlistService.createPlaylist(
      await getActor(),
      await readJsonBody(request),
    );
    return NextResponse.json(playlist, {
      status: 201,
      headers: { Location: `/api/playlists/${playlist.id}` },
    });
  } catch (error) {
    return toErrorResponse(
      error,
      "Failed to create playlist",
      "POST /api/playlists",
    );
  }
}
