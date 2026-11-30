ALTER TABLE profiles ADD COLUMN employment_status TEXT;
ALTER TABLE profiles ADD COLUMN job_title TEXT;
ALTER TABLE profiles ADD COLUMN interests_json TEXT;
ALTER TABLE profiles ADD COLUMN phone TEXT;
ALTER TABLE profiles ADD COLUMN cv_key TEXT;
ALTER TABLE profiles ADD COLUMN show_cv INTEGER NOT NULL DEFAULT 0;
