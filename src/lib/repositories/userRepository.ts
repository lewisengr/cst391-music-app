import { getPool } from "@/lib/db";

// All SQL for the users table lives here.

export interface GitHubUser {
  githubId: string;
  email: string | null;
  name: string | null;
}

// Creates the user on first sign-in, or refreshes their email and name on
// later sign-ins. Returns the user's id in our database.
export async function upsertByGithubId(user: GitHubUser): Promise<number> {
  const res = await getPool().query<{ id: number }>(
    `INSERT INTO users (github_id, email, name)
     VALUES ($1, $2, $3)
     ON CONFLICT (github_id)
     DO UPDATE SET email = EXCLUDED.email, name = EXCLUDED.name, updated_at = now()
     RETURNING id`,
    [user.githubId, user.email, user.name],
  );
  return res.rows[0].id;
}
