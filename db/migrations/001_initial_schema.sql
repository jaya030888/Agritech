-- MandiFair Bihar — Initial PostgreSQL Schema (Render PostgreSQL compatible)
-- Never connect directly from the browser; access only through server-side parameterized queries.

CREATE TABLE IF NOT EXISTS users (
  id TEXT PRIMARY KEY,
  full_name TEXT NOT NULL,
  email TEXT NOT NULL UNIQUE,
  password_hash TEXT NOT NULL,
  role TEXT NOT NULL CHECK (role IN ('farmer', 'buyer')),
  is_demo BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS listings (
  id TEXT PRIMARY KEY,
  operation_id TEXT UNIQUE,
  user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  seller_name TEXT NOT NULL,
  seller_role TEXT NOT NULL CHECK (seller_role IN ('FPO', 'Aggregator', 'Farmer')),
  district TEXT NOT NULL,
  village TEXT,
  crop TEXT NOT NULL CHECK (crop IN ('Paddy', 'Wheat', 'Maize')),
  variety TEXT NOT NULL,
  quantity_quintals INTEGER NOT NULL CHECK (quantity_quintals > 0),
  expected_price_per_quintal NUMERIC(10, 2),
  harvest_date DATE,
  moisture_pct NUMERIC(4, 1) NOT NULL,
  broken_pct NUMERIC(4, 1) NOT NULL,
  foreign_matter_pct NUMERIC(4, 1) NOT NULL,
  uniformity TEXT NOT NULL CHECK (uniformity IN ('High', 'Medium', 'Low')),
  ai_grade_range TEXT,
  ai_confidence TEXT,
  is_demo BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS buyer_requirements (
  id TEXT PRIMARY KEY,
  operation_id TEXT UNIQUE,
  user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  buyer_name TEXT NOT NULL,
  buyer_type TEXT NOT NULL,
  district TEXT NOT NULL,
  distance_km NUMERIC(6, 1) NOT NULL CHECK (distance_km >= 0),
  crop TEXT NOT NULL CHECK (crop IN ('Paddy', 'Wheat', 'Maize')),
  min_quantity_quintals INTEGER NOT NULL CHECK (min_quantity_quintals > 0),
  max_quantity_quintals INTEGER NOT NULL CHECK (max_quantity_quintals >= min_quantity_quintals),
  grade_a_price NUMERIC(10, 2) NOT NULL,
  grade_b_price NUMERIC(10, 2) NOT NULL,
  floor_price NUMERIC(10, 2) NOT NULL,
  floor_rule TEXT NOT NULL,
  payment_terms TEXT NOT NULL,
  credit_cost_pct NUMERIC(4, 2) NOT NULL DEFAULT 0,
  mandi_fee_pct NUMERIC(4, 2) NOT NULL DEFAULT 0,
  transport_rate_per_km_q NUMERIC(6, 2) NOT NULL DEFAULT 2.50,
  is_demo BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS contracts (
  id TEXT PRIMARY KEY,
  operation_id TEXT UNIQUE,
  listing_id TEXT NOT NULL REFERENCES listings(id) ON DELETE CASCADE,
  buyer_req_id TEXT NOT NULL REFERENCES buyer_requirements(id) ON DELETE CASCADE,
  locked_grade_a_price NUMERIC(10, 2) NOT NULL,
  locked_grade_b_price NUMERIC(10, 2) NOT NULL,
  locked_floor_price NUMERIC(10, 2) NOT NULL,
  locked_floor_rule TEXT NOT NULL,
  request_type TEXT NOT NULL CHECK (request_type IN ('sample', 'visit')),
  status TEXT NOT NULL CHECK (status IN ('sample_requested', 'visit_scheduled', 'inspected', 'accepted', 'disputed')),
  ai_estimate_json JSONB,
  inspected_grade TEXT CHECK (inspected_grade IN ('A', 'B', 'Below Floor')),
  inspection_notes TEXT,
  computed_headline_price NUMERIC(10, 2),
  computed_net_payout_per_quintal NUMERIC(10, 2),
  dispute_reason TEXT,
  is_demo BOOLEAN NOT NULL DEFAULT FALSE,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS reference_prices (
  crop TEXT PRIMARY KEY CHECK (crop IN ('Paddy', 'Wheat', 'Maize')),
  msp_per_quintal NUMERIC(10, 2) NOT NULL,
  msp_source TEXT NOT NULL,
  msp_date TEXT NOT NULL,
  market_min NUMERIC(10, 2) NOT NULL,
  market_max NUMERIC(10, 2) NOT NULL,
  market_source TEXT NOT NULL,
  market_date TEXT NOT NULL,
  is_demo BOOLEAN NOT NULL DEFAULT TRUE
);

CREATE TABLE IF NOT EXISTS sync_operations (
  operation_id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  entity_type TEXT NOT NULL,
  entity_id TEXT NOT NULL,
  processed_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_listings_crop_district ON listings (crop, district);
CREATE INDEX IF NOT EXISTS idx_buyer_req_crop_district ON buyer_requirements (crop, district);
CREATE INDEX IF NOT EXISTS idx_contracts_listing_status ON contracts (listing_id, status);
