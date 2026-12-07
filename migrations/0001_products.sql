-- Cache of products looked up on Open Food Facts.
CREATE TABLE IF NOT EXISTS products (
	code TEXT PRIMARY KEY,
	name TEXT NOT NULL DEFAULT '',
	data TEXT NOT NULL,
	fetched_at INTEGER NOT NULL
);
CREATE INDEX IF NOT EXISTS products_fetched_at ON products (fetched_at DESC);
