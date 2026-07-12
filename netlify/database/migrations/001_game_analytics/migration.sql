CREATE TABLE IF NOT EXISTS game_events (
  id BIGSERIAL PRIMARY KEY,
  event_name TEXT NOT NULL,
  session_id TEXT,
  player_id TEXT,
  alias TEXT,
  stage TEXT,
  round_number INTEGER,
  score INTEGER,
  duration_seconds INTEGER,
  device TEXT,
  country TEXT,
  metadata JSONB NOT NULL DEFAULT '{}'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS game_events_event_idx ON game_events(event_name);
CREATE INDEX IF NOT EXISTS game_events_session_idx ON game_events(session_id);
CREATE INDEX IF NOT EXISTS game_events_created_idx ON game_events(created_at);

CREATE TABLE IF NOT EXISTS game_scores (
  id BIGSERIAL PRIMARY KEY,
  session_id TEXT,
  player_id TEXT,
  alias TEXT NOT NULL,
  level_name TEXT NOT NULL,
  score INTEGER NOT NULL DEFAULT 0,
  completed BOOLEAN NOT NULL DEFAULT FALSE,
  duration_seconds INTEGER,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS game_scores_score_idx ON game_scores(score DESC);
