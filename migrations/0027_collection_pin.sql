-- Lets editors pin one collection for Home Picks so publishing evergreen SEO collections
-- doesn't displace the weekly themed pick.
ALTER TABLE collection ADD COLUMN home_pick INTEGER NOT NULL DEFAULT 0;
