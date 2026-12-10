CREATE EXTENSION IF NOT EXISTS pgcrypto;
CREATE TABLE IF NOT EXISTS users (
 id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
 telegram_id BIGINT UNIQUE NOT NULL,
 telegram_username TEXT,
 full_name TEXT,
 callsign TEXT UNIQUE,
 game_nick TEXT,
 rank TEXT NOT NULL DEFAULT 'Курсант',
 role TEXT NOT NULL DEFAULT 'pilot' CHECK (role IN ('pilot','wing_commander','commander','owner','admin')),
 wing TEXT CHECK (wing IN ('1-е звено','2-е звено')),
 preferred_aircraft TEXT,
 language TEXT NOT NULL DEFAULT 'ru' CHECK (language IN ('ru','uk','en')),
 approved BOOLEAN NOT NULL DEFAULT FALSE,
 activity_status TEXT NOT NULL DEFAULT 'pending',
 coins INTEGER NOT NULL DEFAULT 0 CHECK (coins >= 0),
 created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
 updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE TABLE IF NOT EXISTS squadron_settings (
 id INTEGER PRIMARY KEY DEFAULT 1 CHECK (id=1),
 squadron_name TEXT NOT NULL DEFAULT 'ВВС Сакартвело',
 logo_url TEXT,
 updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
INSERT INTO squadron_settings(id) VALUES(1) ON CONFLICT DO NOTHING;
CREATE TABLE IF NOT EXISTS articles (
 id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
 author_id UUID NOT NULL REFERENCES users(id),
 title TEXT NOT NULL,
 body TEXT NOT NULL,
 created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
 updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE TABLE IF NOT EXISTS admin_log (
 id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
 actor_id UUID REFERENCES users(id),
 action TEXT NOT NULL,
 details JSONB NOT NULL DEFAULT '{}',
 created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE TABLE IF NOT EXISTS operations (
 id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
 title TEXT NOT NULL,
 starts_at TIMESTAMPTZ,
 description TEXT NOT NULL DEFAULT '',
 status TEXT NOT NULL DEFAULT 'planned',
 created_by UUID REFERENCES users(id),
 created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE TABLE IF NOT EXISTS calendar_events (
 id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
 title TEXT NOT NULL,
 starts_at TIMESTAMPTZ NOT NULL,
 event_type TEXT NOT NULL CHECK (event_type IN ('operation','training')),
 description TEXT NOT NULL DEFAULT '',
 created_by UUID REFERENCES users(id)
);
CREATE TABLE IF NOT EXISTS pilot_notes (
 id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
 pilot_id UUID NOT NULL REFERENCES users(id),
 content TEXT NOT NULL,
 created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
