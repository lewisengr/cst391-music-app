import { ValidationError } from "@/lib/errors";
import * as users from "@/lib/repositories/userRepository";

// Records a GitHub sign-in and returns the user's id in our database.
// Called from the NextAuth jwt callback, so the id comes from the server-side
// sign-in, never from anything the client sends.
export async function recordSignIn(profile: {
  githubId: string | undefined;
  email?: string | null;
  name?: string | null;
}): Promise<number> {
  const githubId = profile.githubId?.trim();
  if (!githubId) throw new ValidationError("GitHub account id is missing");

  return users.upsertByGithubId({
    githubId,
    email: profile.email?.trim() || null,
    name: profile.name?.trim() || null,
  });
}
