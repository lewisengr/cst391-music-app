import { ForbiddenError, UnauthorizedError } from "@/lib/errors";
import type { Actor } from "@/lib/types";

// Throws an error if the actor is not signed in, or returns the actor if they are
export function requireSignedIn(actor: Actor): NonNullable<Actor> {
  if (!actor) throw new UnauthorizedError();
  return actor;
}

// Throws an error if the actor is not an admin, or returns the actor if they are
export function requireAdmin(actor: Actor): NonNullable<Actor> {
  const signedIn = requireSignedIn(actor);
  if (signedIn.role !== "admin") throw new ForbiddenError("Admins only");
  return signedIn;
}
