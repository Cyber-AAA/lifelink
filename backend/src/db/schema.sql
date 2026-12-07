-- ============================================================================
-- LifeLink Database Schema
-- PostgreSQL + PostGIS for Geospatial Blood Donor Matching
-- ============================================================================

-- 1. Enable PostGIS Extension
CREATE EXTENSION IF NOT EXISTS postgis;
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- 2. Clean Drop (if re-running migrations)
DROP TABLE IF EXISTS fraud_flags CASCADE;
DROP TABLE IF EXISTS certificates CASCADE;
DROP TABLE IF EXISTS camp_registrations CASCADE;
DROP TABLE IF EXISTS messages CASCADE;
DROP TABLE IF EXISTS donation_history CASCADE;
DROP TABLE IF EXISTS request_responses CASCADE;
DROP TABLE IF EXISTS blood_requests CASCADE;
DROP TABLE IF EXISTS blood_stock CASCADE;
DROP TABLE IF EXISTS donation_camps CASCADE;
DROP TABLE IF EXISTS hospitals CASCADE;
DROP TABLE IF EXISTS users CASCADE;

-- 3. Users (Donors, Requesters, Admins)
CREATE TABLE users (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name VARCHAR(255) NOT NULL DEFAULT 'LifeLink Member',
    email VARCHAR(255) UNIQUE,
    phone VARCHAR(50) UNIQUE,
    password_hash VARCHAR(255),
    role VARCHAR(50) NOT NULL DEFAULT 'donor' CHECK (role IN ('donor', 'requester', 'hospital_admin', 'admin')),
    blood_group VARCHAR(10) NOT NULL DEFAULT 'O+' CHECK (blood_group IN ('A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-')),
    is_eligible BOOLEAN DEFAULT true,
    is_verified BOOLEAN DEFAULT false,
    is_banned BOOLEAN NOT NULL DEFAULT false,
    total_donations INT DEFAULT 0,
    response_score INT DEFAULT 100 CHECK (response_score BETWEEN 0 AND 100),
    last_donation_date DATE,
    location GEOGRAPHY(Point, 4326), -- PostGIS Spatial Point (Lon, Lat)
    fuzz_radius_meters INT DEFAULT 500, -- Privacy protection offset
    is_available_p2p BOOLEAN DEFAULT true,
    chat_permission VARCHAR(50) DEFAULT 'all' CHECK (chat_permission IN ('all', 'accepted_only')),
    push_token VARCHAR(255),
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW(),
    CONSTRAINT users_contact_required CHECK (email IS NOT NULL OR phone IS NOT NULL)
);

-- 4. Hospitals & Blood Banks
CREATE TABLE hospitals (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name VARCHAR(255) NOT NULL,
    license_number VARCHAR(100) UNIQUE NOT NULL,
    address TEXT NOT NULL,
    contact_phone VARCHAR(50) NOT NULL,
    is_verified BOOLEAN DEFAULT false,
    verification_status VARCHAR(20) NOT NULL DEFAULT 'pending' CHECK (verification_status IN ('pending', 'approved', 'rejected')),
    verified_at TIMESTAMPTZ,
    location GEOGRAPHY(Point, 4326),
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- 5. Blood Stock (Inventory per Hospital)
CREATE TABLE blood_stock (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    hospital_id UUID NOT NULL REFERENCES hospitals(id) ON DELETE CASCADE,
    blood_group VARCHAR(10) NOT NULL CHECK (blood_group IN ('A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-')),
    units_available INT NOT NULL DEFAULT 0 CHECK (units_available >= 0),
    last_updated TIMESTAMPTZ DEFAULT NOW(),
    UNIQUE(hospital_id, blood_group)
);

-- 6. Emergency Blood Requests (Hospital or Independent Citizen P2P)
CREATE TABLE blood_requests (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    requester_id UUID REFERENCES users(id) ON DELETE SET NULL,
    hospital_id UUID REFERENCES hospitals(id) ON DELETE CASCADE,
    location_name VARCHAR(255), -- For independent P2P clinic, home, or non-partner hospital
    blood_group VARCHAR(10) NOT NULL CHECK (blood_group IN ('A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-')),
    units_needed INT NOT NULL DEFAULT 1 CHECK (units_needed > 0),
    urgency VARCHAR(20) NOT NULL DEFAULT 'normal' CHECK (urgency IN ('critical', 'urgent', 'normal')),
    status VARCHAR(30) NOT NULL DEFAULT 'open' CHECK (status IN ('open', 'matching', 'partially_fulfilled', 'fulfilled', 'expired', 'cancelled')),
    patient_name VARCHAR(255) NOT NULL,
    notes TEXT,
    chat_permission VARCHAR(50) DEFAULT 'all' CHECK (chat_permission IN ('all', 'accepted_only')),
    location GEOGRAPHY(Point, 4326),
    expires_at TIMESTAMPTZ,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- 7. Request Responses (Donor Acceptance & QR Codes)
CREATE TABLE request_responses (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    request_id UUID NOT NULL REFERENCES blood_requests(id) ON DELETE CASCADE,
    donor_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    status VARCHAR(30) NOT NULL DEFAULT 'notified' CHECK (status IN ('notified', 'accepted', 'declined', 'donated', 'no_response')),
    qr_confirmation_code VARCHAR(100) UNIQUE,
    donation_confirmed BOOLEAN DEFAULT false,
    responded_at TIMESTAMPTZ,
    confirmed_at TIMESTAMPTZ,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    UNIQUE(request_id, donor_id) -- Prevents duplicate responses; enables ON CONFLICT UPSERT
);

-- 8. In-App Direct Chat Messages (P2P Donor <-> Requester)
CREATE TABLE messages (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    request_id UUID NOT NULL REFERENCES blood_requests(id) ON DELETE CASCADE,
    sender_id UUID REFERENCES users(id) ON DELETE SET NULL,
    sender_name VARCHAR(255) NOT NULL,
    message TEXT NOT NULL,
    created_at TIMESTAMPTZ DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_messages_request ON messages(request_id);

-- 9. Donation History
CREATE TABLE donation_history (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    donor_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    request_id UUID REFERENCES blood_requests(id) ON DELETE SET NULL,
    hospital_id UUID REFERENCES hospitals(id) ON DELETE SET NULL,
    units INT DEFAULT 1,
    donation_date DATE DEFAULT CURRENT_DATE,
    certificate_url TEXT,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- 10. Digital Certificates & Verification Hashes
CREATE TABLE certificates (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    hash VARCHAR(64) UNIQUE NOT NULL,
    request_id UUID REFERENCES blood_requests(id) ON DELETE SET NULL,
    donor_id UUID REFERENCES users(id) ON DELETE CASCADE,
    donor_name VARCHAR(255) NOT NULL,
    blood_group VARCHAR(10) NOT NULL,
    hospital_name VARCHAR(255) NOT NULL,
    units INT DEFAULT 1,
    donation_date DATE DEFAULT CURRENT_DATE,
    created_at TIMESTAMPTZ DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_certificates_hash ON certificates(hash);

-- 11. Donation Camps & Drives
CREATE TABLE donation_camps (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    title VARCHAR(255) NOT NULL,
    organizer VARCHAR(255) NOT NULL,
    address TEXT NOT NULL,
    location GEOGRAPHY(Point, 4326),
    start_time TIMESTAMPTZ NOT NULL,
    end_time TIMESTAMPTZ NOT NULL,
    max_registrations INT DEFAULT 100,
    current_registrations INT DEFAULT 0,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- 12. Camp Registrations & Roster Booking
CREATE TABLE camp_registrations (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    camp_id UUID NOT NULL REFERENCES donation_camps(id) ON DELETE CASCADE,
    donor_id UUID REFERENCES users(id) ON DELETE SET NULL,
    donor_name VARCHAR(255) NOT NULL,
    donor_phone VARCHAR(50) NOT NULL,
    blood_group VARCHAR(10) NOT NULL,
    slot_time VARCHAR(50) NOT NULL,
    pass_code VARCHAR(100),
    status VARCHAR(30) DEFAULT 'registered',
    created_at TIMESTAMPTZ DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_camp_reg_camp ON camp_registrations(camp_id);

-- 13. Fraud & Abuse Flags
CREATE TABLE fraud_flags (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    rule VARCHAR(255) NOT NULL,
    severity VARCHAR(20) NOT NULL CHECK (severity IN ('low', 'medium', 'high')),
    subject VARCHAR(255) NOT NULL,
    detail TEXT NOT NULL,
    flagged_at TIMESTAMPTZ DEFAULT NOW(),
    dismissed BOOLEAN NOT NULL DEFAULT false
);
CREATE INDEX IF NOT EXISTS idx_fraud_flags_dismissed ON fraud_flags(dismissed);

-- ============================================================================
-- SPATIAL GIST INDEXES (Sub-millisecond PostGIS radius queries)
-- ============================================================================
CREATE INDEX IF NOT EXISTS idx_users_location ON users USING GIST(location);
CREATE INDEX IF NOT EXISTS idx_hospitals_location ON hospitals USING GIST(location);
CREATE INDEX IF NOT EXISTS idx_requests_location ON blood_requests USING GIST(location);
CREATE INDEX IF NOT EXISTS idx_camps_location ON donation_camps USING GIST(location);

-- Standard lookup indexes
CREATE INDEX IF NOT EXISTS idx_users_role_blood ON users(role, blood_group, is_eligible);
CREATE INDEX IF NOT EXISTS idx_hospitals_verification ON hospitals(verification_status, is_verified);
CREATE INDEX IF NOT EXISTS idx_requests_status ON blood_requests(status);
CREATE INDEX IF NOT EXISTS idx_stock_hospital ON blood_stock(hospital_id);
