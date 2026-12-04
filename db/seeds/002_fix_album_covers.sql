-- Replace Wikipedia cover links that no longer load (moved files, retired
-- thumbnail sizes, hotlink rate limits) with Cover Art Archive links.
UPDATE albums SET image = CASE title
  WHEN 'With the Beatles' THEN 'https://coverartarchive.org/release-group/a63dc65f-09f2-359b-a10e-648f00ecd96c/front-500'
  WHEN 'Help!' THEN 'https://coverartarchive.org/release-group/0d44e1cb-c6e0-3453-8b68-4d2082f05421/front-500'
  WHEN 'Sgt. Pepper''s Lonely Hearts Club Band' THEN 'https://coverartarchive.org/release-group/9f7a4c28-8fa2-3113-929c-c47a9f7982c3/front-500'
  WHEN 'The Beatles (White albums)' THEN 'https://coverartarchive.org/release-group/71aa4dac-b705-4b6e-be77-ecfa8c238ad0/front-500'
  WHEN 'Yellow Submarine' THEN 'https://coverartarchive.org/release-group/8d5f4b07-7e2e-4ffa-ac90-e4772c4d8525/front-500'
  WHEN 'Abbey Road' THEN 'https://coverartarchive.org/release-group/9162580e-5df4-32de-80cc-f45a8d8a9b1d/front-500'
  WHEN 'Let It Be' THEN 'https://coverartarchive.org/release-group/bff544a7-56e0-3ed6-9e0f-3b676cca9111/front-500'
END
WHERE artist = 'The Beatles'
  AND title IN ('With the Beatles', 'Help!', 'Sgt. Pepper''s Lonely Hearts Club Band',
                'The Beatles (White albums)', 'Yellow Submarine', 'Abbey Road', 'Let It Be');
