ALTER TABLE events ADD COLUMN checkin_code TEXT;
ALTER TABLE events ADD COLUMN badge_title TEXT;
ALTER TABLE events ADD COLUMN badge_description TEXT;

CREATE UNIQUE INDEX IF NOT EXISTS idx_events_checkin_code ON events(checkin_code);

CREATE TABLE IF NOT EXISTS user_badges (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL,
  event_id TEXT,
  badge_title TEXT NOT NULL,
  badge_description TEXT,
  awarded_at TEXT NOT NULL,
  UNIQUE(user_id, event_id),
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
  FOREIGN KEY (event_id) REFERENCES events(id) ON DELETE SET NULL
);

CREATE INDEX IF NOT EXISTS idx_user_badges_user ON user_badges(user_id, awarded_at DESC);
