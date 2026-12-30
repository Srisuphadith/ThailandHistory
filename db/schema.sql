-- โครงตาม PLAN.md ข้อ 5.5 ส่วนที่เพิ่มจากแผน:
--   claim.section เพิ่ม entry/exit (นายกฯ), constitution/fate/counting (รัฐประหาร)
--   coup.no = ลำดับภายในกลุ่มสี, coup.end_date, coup.during_gap_id
PRAGMA foreign_keys = ON;

CREATE TABLE person (
  id TEXT PRIMARY KEY,
  name_th TEXT NOT NULL,
  aliases TEXT
);

CREATE TABLE person_image (
  person_id TEXT PRIMARY KEY REFERENCES person(id),
  file TEXT NOT NULL,
  credit TEXT NOT NULL,
  source_url TEXT NOT NULL,
  license TEXT NOT NULL
);

CREATE TABLE term (
  id TEXT PRIMARY KEY,
  person_id TEXT NOT NULL REFERENCES person(id),
  seq INTEGER NOT NULL UNIQUE,
  start_date TEXT NOT NULL,
  end_date TEXT,
  CHECK (end_date IS NULL OR end_date >= start_date)
);

CREATE TABLE term_gap (
  id TEXT PRIMARY KEY,
  start_date TEXT NOT NULL,
  end_date TEXT NOT NULL,
  label TEXT NOT NULL,
  CHECK (end_date >= start_date)
);

CREATE TABLE coup (
  id TEXT PRIMARY KEY,
  seq INTEGER NOT NULL UNIQUE,
  no INTEGER NOT NULL,
  title TEXT NOT NULL,
  date TEXT NOT NULL,
  end_date TEXT,
  outcome TEXT NOT NULL CHECK (outcome IN ('success','failed','plot')),
  during_term_id TEXT REFERENCES term(id),
  during_gap_id TEXT REFERENCES term_gap(id)
);

CREATE TABLE coup_person (
  coup_id TEXT NOT NULL REFERENCES coup(id),
  person_id TEXT NOT NULL REFERENCES person(id),
  role TEXT NOT NULL CHECK (role IN ('leader','accused','target','ousted','installed')),
  PRIMARY KEY (coup_id, person_id, role)
);

CREATE TABLE event (
  id TEXT PRIMARY KEY,
  title TEXT NOT NULL,
  start_date TEXT NOT NULL,
  end_date TEXT,
  category TEXT NOT NULL CHECK (category IN ('policy','crisis','external','politics','disaster')),
  featured INTEGER NOT NULL DEFAULT 0 CHECK (featured IN (0,1)),
  importance_note TEXT
);

CREATE TABLE event_term (
  event_id TEXT NOT NULL REFERENCES event(id),
  term_id TEXT NOT NULL REFERENCES term(id),
  PRIMARY KEY (event_id, term_id)
);

CREATE TABLE claim (
  id TEXT PRIMARY KEY,
  event_id TEXT REFERENCES event(id),
  term_id TEXT REFERENCES term(id),
  gap_id TEXT REFERENCES term_gap(id),
  coup_id TEXT REFERENCES coup(id),
  section TEXT NOT NULL CHECK (section IN
    ('entry','exit','summary','what','cause','result','impact','constitution','fate','counting')),
  kind TEXT NOT NULL CHECK (kind IN ('fact','analysis')),
  body TEXT NOT NULL,
  confidence TEXT CHECK (confidence IN ('high','medium','low')),
  model TEXT,
  analyzed_at TEXT,
  sort INTEGER NOT NULL DEFAULT 0,
  CHECK ((event_id IS NOT NULL) + (term_id IS NOT NULL)
         + (gap_id IS NOT NULL) + (coup_id IS NOT NULL) = 1),
  CHECK (kind = 'fact' OR (confidence IS NOT NULL
         AND model IS NOT NULL AND analyzed_at IS NOT NULL))
);

CREATE TABLE source (
  id TEXT PRIMARY KEY,
  ref_no INTEGER NOT NULL UNIQUE,
  title TEXT NOT NULL,
  author TEXT,
  publisher TEXT NOT NULL,
  published_at TEXT,
  accessed_at TEXT NOT NULL,
  url TEXT NOT NULL,
  archive_url TEXT,
  tier INTEGER NOT NULL CHECK (tier BETWEEN 1 AND 4)
);

CREATE TABLE claim_source (
  claim_id TEXT NOT NULL REFERENCES claim(id),
  source_id TEXT NOT NULL REFERENCES source(id),
  locator TEXT NOT NULL DEFAULT '',
  PRIMARY KEY (claim_id, source_id, locator)
);

CREATE TABLE observation (
  indicator TEXT NOT NULL,
  area TEXT NOT NULL,
  year INTEGER NOT NULL,
  value REAL NOT NULL,
  source_id TEXT NOT NULL REFERENCES source(id),
  PRIMARY KEY (indicator, area, year)
);

CREATE VIRTUAL TABLE search USING fts5(
  title, body, aliases,
  ref_type UNINDEXED, ref_id UNINDEXED,
  category UNINDEXED, year_from UNINDEXED, year_to UNINDEXED, href UNINDEXED,
  tokenize = 'trigram'
);
