import { NextRequest, NextResponse } from "next/server";
import { toErrorResponse } from "@/lib/http";
import * as albumService from "@/lib/services/albumService";

// GET /api/albums/search/artist/:searchTerm  (public)
export async function GET(
  _request: NextRequest,
  context: { params: Promise<{ searchTerm: string }> },
) {
  const { searchTerm } = await context.params;
  try {
    return NextResponse.json(
      await albumService.searchAlbums("artist", searchTerm),
    );
  } catch (error) {
    return toErrorResponse(
      error,
      "Failed to search albums by artist",
      `GET /api/albums/search/artist/${searchTerm}`,
    );
  }
}
