import { NextRequest, NextResponse } from "next/server";
import { ServiceError } from "@/lib/errors";

export function jsonError(status: number, error: string) {
  return NextResponse.json({ error }, { status });
}

// Turns an error thrown by a service into an HTTP response. Known service
// errors keep their status and message; anything else is logged and becomes
// a generic 500 so internal details never reach the client.
export function toErrorResponse(
  error: unknown,
  fallbackMessage: string,
  context: string,
) {
  if (error instanceof ServiceError) {
    return jsonError(error.status, error.message);
  }
  console.error(`${context} error:`, error);
  return jsonError(500, fallbackMessage);
}

export function noContent() {
  return new NextResponse(null, { status: 204 });
}

// Accepts a positive whole number given as a number or a string of digits.
export function parseId(value: unknown): number | null {
  if (typeof value === "number") {
    return Number.isInteger(value) && value > 0 ? value : null;
  }
  if (typeof value === "string" && /^\d+$/.test(value)) {
    const id = Number(value);
    return id > 0 && Number.isSafeInteger(id) ? id : null;
  }
  return null;
}

// Returns the parsed body, or undefined when it is missing or not valid JSON.
export async function readJsonBody(request: NextRequest): Promise<unknown> {
  try {
    return await request.json();
  } catch {
    return undefined;
  }
}
