import { NextRequest, NextResponse } from "next/server";
import { jsonError, parseId, readJsonBody, toErrorResponse } from "@/lib/http";
import * as playlistService from "@/lib/services/playlistService";

// GET /api/playlists?userId=
// Planned access: customer sees only their own playlists, admin sees all
export async function GET(request: NextRequest) {
  const userIdParam = request.nextUrl.searchParams.get("userId");
  const userId = userIdParam === null ? null : parseId(userIdParam);
  if (userIdParam !== null && userId === null) {
    return jsonError(400, "userId must be a positive integer");
  }

  try {
    return NextResponse.json(await playlistService.listPlaylists(userId));
  } catch (error) {
    return toErrorResponse(error, "Failed to fetch playlists", "GET /api/playlists");
  }
}

// POST /api/playlists  { name, description?, userId? }
// Planned access: customer only; the signed-in user becomes the owner.
export async function POST(request: NextRequest) {
  try {
    const playlist = await playlistService.createPlaylist(await readJsonBody(request));
    return NextResponse.json(playlist, {
      status: 201,
      headers: { Location: `/api/playlists/${playlist.id}` },
    });
  } catch (error) {
    return toErrorResponse(error, "Failed to create playlist", "POST /api/playlists");
  }
}
