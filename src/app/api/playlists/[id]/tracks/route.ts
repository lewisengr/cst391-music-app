import { NextRequest, NextResponse } from "next/server";
import { jsonError, parseId, readJsonBody, toErrorResponse } from "@/lib/http";
import { getActor } from "@/lib/auth";
import * as playlistService from "@/lib/services/playlistService";

type Context = { params: Promise<{ id: string }> };

// POST /api/playlists/:id/tracks  { trackId }
export async function POST(request: NextRequest, context: Context) {
  const playlistId = parseId((await context.params).id);
  if (playlistId === null) return jsonError(400, "Invalid playlist id");

  try {
    const entry = await playlistService.addTrack(
      await getActor(),
      playlistId,
      await readJsonBody(request),
    );
    return NextResponse.json(entry, {
      status: 201,
      headers: { Location: `/api/playlists/${playlistId}` },
    });
  } catch (error) {
    return toErrorResponse(
      error,
      "Failed to add track to playlist",
      `POST /api/playlists/${playlistId}/tracks`,
    );
  }
}
