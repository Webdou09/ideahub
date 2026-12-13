SET client_encoding = 'UTF8';


CREATE TABLE IF NOT EXISTS users (
  id            SERIAL PRIMARY KEY,
  username      VARCHAR(30)  NOT NULL UNIQUE,   -- BR01
  email         VARCHAR(255) NOT NULL UNIQUE,   -- BR01
  password_hash TEXT         NOT NULL,          -- لا نخزن كلمة المرور نفسها
  full_name     VARCHAR(100),
  bio           TEXT,
  avatar_url    TEXT,
  role          VARCHAR(10)  NOT NULL DEFAULT 'member'  -- BR02
                CHECK (role IN ('member', 'admin')),
  created_at    TIMESTAMPTZ  NOT NULL DEFAULT NOW()
);


CREATE TABLE IF NOT EXISTS ideas (
  id               SERIAL PRIMARY KEY,
  user_id          INTEGER      NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  title            VARCHAR(150) NOT NULL,
  description      TEXT         NOT NULL,
  category         VARCHAR(50)  NOT NULL,
  status           VARCHAR(10)  NOT NULL DEFAULT 'pending'  -- BR03
                   CHECK (status IN ('pending', 'approved', 'rejected', 'archived')),
  is_featured      BOOLEAN      NOT NULL DEFAULT FALSE,
  rejection_reason TEXT,
  created_at       TIMESTAMPTZ  NOT NULL DEFAULT NOW(),
  published_at     TIMESTAMPTZ,  -- فارغ حتى الموافقة
  updated_at       TIMESTAMPTZ  NOT NULL DEFAULT NOW(),
  CHECK (NOT is_featured OR status = 'approved'),                  -- BR10
  CHECK (status <> 'rejected' OR rejection_reason IS NOT NULL)     -- BR12
);


CREATE TABLE IF NOT EXISTS votes (
  id         SERIAL PRIMARY KEY,
  user_id    INTEGER     NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  idea_id    INTEGER     NOT NULL REFERENCES ideas(id) ON DELETE CASCADE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (user_id, idea_id)  -- BR06: صوت واحد لكل فكرة
);


CREATE TABLE IF NOT EXISTS comments (
  id         SERIAL PRIMARY KEY,
  user_id    INTEGER     NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  idea_id    INTEGER     NOT NULL REFERENCES ideas(id) ON DELETE CASCADE,
  content    TEXT        NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);