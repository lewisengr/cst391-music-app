import { connection, NextResponse } from "next/server";
import { toErrorResponse } from "@/lib/http";
import * as albumService from "@/lib/services/albumService";

// GET /api/artists  (public)
export async function GET() {
  await connection(); // read the database on every request, not at build time
  try {
    return NextResponse.json(await albumService.listArtists());
  } catch (error) {
    return toErrorResponse(
      error,
      "Failed to fetch artists",
      "GET /api/artists",
    );
  }
}
