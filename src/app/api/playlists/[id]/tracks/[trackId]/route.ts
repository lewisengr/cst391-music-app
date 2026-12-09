import { NextRequest } from "next/server";
import { jsonError, noContent, parseId, toErrorResponse } from "@/lib/http";
import { getActor } from "@/lib/auth";
import * as playlistService from "@/lib/services/playlistService";

type Context = { params: Promise<{ id: string; trackId: string }> };

// DELETE /api/playlists/:id/tracks/:trackId
export async function DELETE(_request: NextRequest, context: Context) {
  const params = await context.params;
  const playlistId = parseId(params.id);
  const trackId = parseId(params.trackId);
  if (playlistId === null || trackId === null) {
    return jsonError(400, "Invalid playlist id or track id");
  }

  try {
    await playlistService.removeTrack(await getActor(), playlistId, trackId);
    return noContent();
  } catch (error) {
    return toErrorResponse(
      error,
      "Failed to remove track from playlist",
      `DELETE /api/playlists/${playlistId}/tracks/${trackId}`,
    );
  }
}
