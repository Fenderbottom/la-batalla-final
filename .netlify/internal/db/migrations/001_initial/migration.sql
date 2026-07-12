CREATE TABLE IF NOT EXISTS profiles (
  user_id TEXT PRIMARY KEY,
  alias VARCHAR(20) NOT NULL,
  is_public BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE UNIQUE INDEX IF NOT EXISTS profiles_alias_lower_unique ON profiles (LOWER(alias));

CREATE TABLE IF NOT EXISTS game_sessions (
  token UUID PRIMARY KEY,
  user_id TEXT NOT NULL,
  started_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  finished_at TIMESTAMPTZ,
  status VARCHAR(20) NOT NULL DEFAULT 'active'
);

CREATE INDEX IF NOT EXISTS sessions_user_started_idx ON game_sessions (user_id, started_at DESC);

CREATE TABLE IF NOT EXISTS scores (
  id BIGSERIAL PRIMARY KEY,
  user_id TEXT NOT NULL REFERENCES profiles(user_id) ON DELETE CASCADE,
  session_token UUID NOT NULL UNIQUE REFERENCES game_sessions(token),
  score INTEGER NOT NULL CHECK (score >= 0 AND score <= 100000),
  level VARCHAR(20) NOT NULL,
  completed BOOLEAN NOT NULL DEFAULT FALSE,
  duration_seconds INTEGER NOT NULL,
  status VARCHAR(20) NOT NULL DEFAULT 'review',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS scores_public_ranking_idx ON scores (status, score DESC);
CREATE INDEX IF NOT EXISTS scores_user_idx ON scores (user_id, score DESC);
