import { NextRequest, NextResponse } from "next/server";
import {
  jsonError,
  noContent,
  parseId,
  readJsonBody,
  toErrorResponse,
} from "@/lib/http";
import { getActor } from "@/lib/auth";
import * as playlistService from "@/lib/services/playlistService";

type Context = { params: Promise<{ id: string }> };

// GET /api/playlists/:id
export async function GET(_request: NextRequest, context: Context) {
  const id = parseId((await context.params).id);
  if (id === null) return jsonError(400, "Invalid playlist id");

  try {
    return NextResponse.json(
      await playlistService.getPlaylist(await getActor(), id),
    );
  } catch (error) {
    return toErrorResponse(
      error,
      "Failed to fetch playlist",
      `GET /api/playlists/${id}`,
    );
  }
}

// PUT /api/playlists/:id  { name, description? }
export async function PUT(request: NextRequest, context: Context) {
  const id = parseId((await context.params).id);
  if (id === null) return jsonError(400, "Invalid playlist id");

  try {
    return NextResponse.json(
      await playlistService.updatePlaylist(
        await getActor(),
        id,
        await readJsonBody(request),
      ),
    );
  } catch (error) {
    return toErrorResponse(
      error,
      "Failed to update playlist",
      `PUT /api/playlists/${id}`,
    );
  }
}

// DELETE /api/playlists/:id
export async function DELETE(_request: NextRequest, context: Context) {
  const id = parseId((await context.params).id);
  if (id === null) return jsonError(400, "Invalid playlist id");

  try {
    await playlistService.deletePlaylist(await getActor(), id);
    return noContent();
  } catch (error) {
    return toErrorResponse(
      error,
      "Failed to delete playlist",
      `DELETE /api/playlists/${id}`,
    );
  }
}
