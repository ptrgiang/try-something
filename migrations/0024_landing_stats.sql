-- Which page a visit from a known source started on, so a source like an answer engine can be traced to the pages it
-- links to. Same visitor-day steps as funnel_source_daily; visits with no known source ('direct') aren't stored here.
ALTER TABLE visit_day ADD COLUMN landing TEXT NOT NULL DEFAULT '';

CREATE TABLE IF NOT EXISTS funnel_landing_daily (
  day TEXT NOT NULL,
  source TEXT NOT NULL,
  path TEXT NOT NULL,
  visits INTEGER NOT NULL DEFAULT 0,
  engaged INTEGER NOT NULL DEFAULT 0,
  tried INTEGER NOT NULL DEFAULT 0,
  PRIMARY KEY (day, source, path)
);
