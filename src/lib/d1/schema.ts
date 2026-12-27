// Dinma Logistics tables in Cloudflare D1 (SQLite), made automatically on first use.
// Same shape as the old Supabase schema in supabase/ (kept for reference).
export const schema = `
CREATE TABLE IF NOT EXISTS seq (name TEXT PRIMARY KEY, v INTEGER NOT NULL);
INSERT OR IGNORE INTO seq (name, v) VALUES ('shipment', 1000);

CREATE TABLE IF NOT EXISTS profiles (
  id TEXT PRIMARY KEY,
  email TEXT NOT NULL UNIQUE COLLATE NOCASE,
  full_name TEXT,
  role TEXT NOT NULL DEFAULT 'customer' CHECK (role IN ('customer', 'admin')),
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now'))
);

CREATE TABLE IF NOT EXISTS shipments (
  id TEXT PRIMARY KEY,
  tracking_no TEXT NOT NULL UNIQUE COLLATE NOCASE,
  customer_id TEXT REFERENCES profiles (id) ON DELETE SET NULL,
  customer_email TEXT NOT NULL,
  goods TEXT NOT NULL CHECK (length(goods) BETWEEN 1 AND 500),
  mode TEXT NOT NULL CHECK (mode IN ('Air', 'Sea')),
  delivery TEXT NOT NULL DEFAULT 'To be confirmed',
  weight_kg REAL CHECK (weight_kg IS NULL OR weight_kg >= 0),
  status INTEGER NOT NULL DEFAULT 0 CHECK (status BETWEEN 0 AND 6),
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now')),
  updated_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now'))
);
CREATE INDEX IF NOT EXISTS shipments_customer_id_idx ON shipments (customer_id);
CREATE INDEX IF NOT EXISTS shipments_customer_email_idx ON shipments (customer_email COLLATE NOCASE);

CREATE TABLE IF NOT EXISTS shipment_events (
  id TEXT PRIMARY KEY,
  shipment_id TEXT NOT NULL REFERENCES shipments (id) ON DELETE CASCADE,
  status INTEGER NOT NULL CHECK (status BETWEEN 0 AND 6),
  note TEXT CHECK (note IS NULL OR length(note) <= 500),
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now'))
);
CREATE INDEX IF NOT EXISTS shipment_events_shipment_idx ON shipment_events (shipment_id, created_at);

CREATE TABLE IF NOT EXISTS shipment_photos (
  id TEXT PRIMARY KEY,
  shipment_id TEXT NOT NULL REFERENCES shipments (id) ON DELETE CASCADE,
  path TEXT NOT NULL,
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now'))
);
CREATE INDEX IF NOT EXISTS shipment_photos_shipment_idx ON shipment_photos (shipment_id, created_at);

CREATE TABLE IF NOT EXISTS quote_requests (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL CHECK (length(name) BETWEEN 1 AND 100),
  phone TEXT NOT NULL CHECK (length(phone) BETWEEN 1 AND 30),
  goods TEXT NOT NULL CHECK (length(goods) BETWEEN 1 AND 1000),
  mode TEXT NOT NULL DEFAULT 'Not sure' CHECK (mode IN ('Air', 'Sea', 'Not sure')),
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now'))
);

CREATE TABLE IF NOT EXISTS incoming_parcels (
  id TEXT PRIMARY KEY,
  customer_id TEXT REFERENCES profiles (id) ON DELETE SET NULL,
  vendor TEXT CHECK (vendor IS NULL OR length(vendor) <= 100),
  description TEXT NOT NULL CHECK (length(description) BETWEEN 1 AND 300),
  china_tracking_no TEXT NOT NULL CHECK (length(china_tracking_no) BETWEEN 5 AND 60),
  status TEXT NOT NULL DEFAULT 'expected' CHECK (status IN ('expected', 'received', 'packed')),
  received_at TEXT,
  shipment_id TEXT REFERENCES shipments (id) ON DELETE SET NULL,
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now'))
);
CREATE UNIQUE INDEX IF NOT EXISTS incoming_parcels_tracking_uidx ON incoming_parcels (china_tracking_no COLLATE NOCASE);
CREATE INDEX IF NOT EXISTS incoming_parcels_customer_idx ON incoming_parcels (customer_id, status);
CREATE INDEX IF NOT EXISTS incoming_parcels_shipment_idx ON incoming_parcels (shipment_id);
`;
