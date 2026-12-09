-- Milestone 5: users who sign in with GitHub, and playlist ownership.
-- Safe to run more than once.
--
-- The role (admin/user) is NOT stored here. It is worked out on the server
-- from the ADMIN_EMAILS environment variable on every request, so it cannot
-- be changed through the database or by the client.

CREATE TABLE IF NOT EXISTS users (
  id          SERIAL PRIMARY KEY,
  github_id   VARCHAR(50)  NOT NULL UNIQUE,  -- GitHub account id (stable even if the email changes)
  email       VARCHAR(255),                  -- GitHub email, when public
  name        VARCHAR(100),                  -- GitHub display name
  created_at  TIMESTAMPTZ  NOT NULL DEFAULT now(),
  updated_at  TIMESTAMPTZ  NOT NULL DEFAULT now()
);

-- The Milestone 4 sample playlists used made-up owner ids (1 and 2) before
-- users existed. Clear any owner id that does not match a real user so the
-- foreign key can be added; admins see these playlists as "No owner".
UPDATE playlists
   SET user_id = NULL
 WHERE user_id IS NOT NULL
   AND user_id NOT IN (SELECT id FROM users);

-- playlists.user_id now points at users. Deleting a user deletes their playlists.
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint WHERE conname = 'playlists_user_id_fkey'
  ) THEN
    ALTER TABLE playlists
      ADD CONSTRAINT playlists_user_id_fkey
      FOREIGN KEY (user_id) REFERENCES users (id) ON DELETE CASCADE;
  END IF;
END $$;
