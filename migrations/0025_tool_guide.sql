-- A short guide an editor writes for the tool page, one item per line. Empty means the page leaves that section out.
-- similar_tools lines are "slug: how it differs"; a tool that isn't published is skipped when the page is shown.
ALTER TABLE tool ADD COLUMN how_to TEXT NOT NULL DEFAULT '';
ALTER TABLE tool ADD COLUMN good_to_know TEXT NOT NULL DEFAULT '';
ALTER TABLE tool ADD COLUMN similar_tools TEXT NOT NULL DEFAULT '';
