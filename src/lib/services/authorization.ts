import { ForbiddenError, UnauthorizedError } from "@/lib/errors";
import type { Actor } from "@/lib/types";

// Role rules shared by the services.

export function requireSignedIn(actor: Actor): NonNullable<Actor> {
  if (!actor) throw new UnauthorizedError();
  return actor;
}

export function requireAdmin(actor: Actor): NonNullable<Actor> {
  const signedIn = requireSignedIn(actor);
  if (signedIn.role !== "admin") throw new ForbiddenError("Admins only");
  return signedIn;
}
