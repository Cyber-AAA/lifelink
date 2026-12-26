-- ============================================================================
-- LifeLink Demo Seed Data
-- ============================================================================

-- 1. Insert Verified Hospitals & 1 Pending Hospital
INSERT INTO hospitals (id, name, license_number, address, contact_phone, is_verified, verification_status, verified_at, location) VALUES
(
    'a0000000-0000-0000-0000-000000000001',
    'City General Hospital',
    'HOSP-2024-001',
    '100 Healthcare Blvd, Downtown',
    '+1-555-0199',
    true,
    'approved',
    NOW() - INTERVAL '30 days',
    ST_SetSRID(ST_MakePoint(74.3587, 31.5204), 4326) -- Central Hospital
),
(
    'a0000000-0000-0000-0000-000000000002',
    'Metropolitan Health Center',
    'HOSP-2024-042',
    '45 Emergency Way, North District',
    '+1-555-0142',
    true,
    'approved',
    NOW() - INTERVAL '15 days',
    ST_SetSRID(ST_MakePoint(74.3750, 31.5450), 4326) -- ~3.5 km North-East
),
(
    'a0000000-0000-0000-0000-000000000003',
    'St. Jude Trauma Institute',
    'HOSP-2024-088',
    '12 South Expressway, Westside',
    '+1-555-0188',
    true,
    'approved',
    NOW() - INTERVAL '7 days',
    ST_SetSRID(ST_MakePoint(74.3200, 31.4900), 4326) -- ~5.2 km South-West
),
(
    'a0000000-0000-0000-0000-000000000004',
    'Riverside Community Hospital',
    'HOSP-2026-014',
    '42 River Road, North District',
    '+1-555-0149',
    false,
    'pending',
    NULL,
    ST_SetSRID(ST_MakePoint(74.3690, 31.5390), 4326) -- Pending admin verification
)
ON CONFLICT DO NOTHING;

-- 2. Insert Blood Stock for Hospitals
INSERT INTO blood_stock (hospital_id, blood_group, units_available) VALUES
-- City General
('a0000000-0000-0000-0000-000000000001', 'A+', 14),
('a0000000-0000-0000-0000-000000000001', 'A-', 3),
('a0000000-0000-0000-0000-000000000001', 'B+', 9),
('a0000000-0000-0000-0000-000000000001', 'B-', 2),
('a0000000-0000-0000-0000-000000000001', 'AB+', 6),
('a0000000-0000-0000-0000-000000000001', 'AB-', 1),
('a0000000-0000-0000-0000-000000000001', 'O+', 18),
('a0000000-0000-0000-0000-000000000001', 'O-', 2),

-- Metropolitan Health
('a0000000-0000-0000-0000-000000000002', 'A+', 8),
('a0000000-0000-0000-0000-000000000002', 'A-', 1),
('a0000000-0000-0000-0000-000000000002', 'B+', 4),
('a0000000-0000-0000-0000-000000000002', 'B-', 0),
('a0000000-0000-0000-0000-000000000002', 'AB+', 5),
('a0000000-0000-0000-0000-000000000002', 'AB-', 0),
('a0000000-0000-0000-0000-000000000002', 'O+', 11),
('a0000000-0000-0000-0000-000000000002', 'O-', 1)
ON CONFLICT (hospital_id, blood_group) DO NOTHING;

-- 3. Insert Demo Donors with PostGIS Points
INSERT INTO users (id, name, email, phone, role, blood_group, is_eligible, is_verified, total_donations, response_score, last_donation_date, location) VALUES
(
    'b0000000-0000-0000-0000-000000000001',
    'Alex Rivera',
    'alex.rivera@example.com',
    '+1-555-1001',
    'donor',
    'B+',
    true,
    true,
    8,
    95,
    CURRENT_DATE - INTERVAL '115 days',
    ST_SetSRID(ST_MakePoint(74.3620, 31.5280), 4326) -- ~1.1 km from City General
),
(
    'b0000000-0000-0000-0000-000000000002',
    'Maria Santos',
    'maria.santos@example.com',
    '+1-555-1002',
    'donor',
    'O-', -- Universal donor!
    true,
    true,
    5,
    92,
    CURRENT_DATE - INTERVAL '102 days',
    ST_SetSRID(ST_MakePoint(74.3490, 31.5150), 4326) -- ~1.3 km from City General
),
(
    'b0000000-0000-0000-0000-000000000003',
    'Tariq Malik',
    'tariq.malik@example.com',
    '+1-555-1003',
    'donor',
    'B+',
    true,
    true,
    3,
    88,
    CURRENT_DATE - INTERVAL '95 days',
    ST_SetSRID(ST_MakePoint(74.3800, 31.5350), 4326) -- ~2.8 km away
),
(
    'b0000000-0000-0000-0000-000000000004',
    'Zainab Hassan',
    'zainab.hassan@example.com',
    '+1-555-1004',
    'donor',
    'A+',
    true,
    true,
    2,
    90,
    CURRENT_DATE - INTERVAL '140 days',
    ST_SetSRID(ST_MakePoint(74.3350, 31.5050), 4326) -- ~3.1 km away
),
(
    'b0000000-0000-0000-0000-000000000005',
    'David Chen',
    'david.chen@example.com',
    '+1-555-1005',
    'donor',
    'O+',
    true,
    false,
    1,
    75,
    CURRENT_DATE - INTERVAL '92 days',
    ST_SetSRID(ST_MakePoint(74.3950, 31.5450), 4326) -- ~4.5 km away
),
(
    'b0000000-0000-0000-0000-000000000006',
    'Hassan Raza',
    'hassan.raza@example.com',
    '+1-555-1006',
    'donor',
    'B-',
    true,
    true,
    6,
    97,
    CURRENT_DATE - INTERVAL '130 days',
    ST_SetSRID(ST_MakePoint(74.3100, 31.4850), 4326) -- ~6.2 km away
),
(
    'b0000000-0000-0000-0000-000000000007',
    'Elena Rostova',
    'elena.rostova@example.com',
    '+1-555-1007',
    'donor',
    'AB+',
    true,
    true,
    11,
    99,
    CURRENT_DATE - INTERVAL '160 days',
    ST_SetSRID(ST_MakePoint(74.4200, 31.5600), 4326) -- ~8.0 km away
),
(
    'b0000000-0000-0000-0000-000000000008',
    'Ineligible Donor Test',
    'cooldown.donor@example.com',
    '+1-555-1008',
    'donor',
    'B+',
    false, -- Under 90-day cooldown!
    true,
    2,
    80,
    CURRENT_DATE - INTERVAL '25 days',
    ST_SetSRID(ST_MakePoint(74.3600, 31.5210), 4326) -- Very close (0.2 km), but NOT ELIGIBLE
)
ON CONFLICT DO NOTHING;

-- 4. Insert Demo Requester User
INSERT INTO users (id, name, email, phone, role, blood_group, is_eligible) VALUES
(
    'c0000000-0000-0000-0000-000000000001',
    'Dr. Arshad Khan',
    'dr.arshad@cityhospital.com',
    '+1-555-2001',
    'hospital_admin',
    'O+',
    false
)
ON CONFLICT DO NOTHING;

-- 5. Insert Donation Camps
INSERT INTO donation_camps (id, title, organizer, address, start_time, end_time, max_registrations, current_registrations, location) VALUES
(
    'd0000000-0000-0000-0000-000000000001',
    'City Center Community Blood Drive',
    'Red Cross & LifeLink Alliance',
    'Grand Plaza, Central Avenue',
    NOW() + INTERVAL '5 days',
    NOW() + INTERVAL '5 days 8 hours',
    100,
    42,
    ST_SetSRID(ST_MakePoint(74.3550, 31.5180), 4326)
),
(
    'd0000000-0000-0000-0000-000000000002',
    'University Campus Life Drive',
    'Student Healthcare Society',
    'Student Pavilion, North Campus',
    NOW() + INTERVAL '12 days',
    NOW() + INTERVAL '12 days 6 hours',
    150,
    89,
    ST_SetSRID(ST_MakePoint(74.3800, 31.5500), 4326)
)
ON CONFLICT DO NOTHING;

-- 6. Insert Sample Fraud Flags for Admin Review
INSERT INTO fraud_flags (id, rule, severity, subject, detail, flagged_at, dismissed) VALUES
(
    'f0000000-0000-0000-0000-000000000001',
    'multiple_requests_same_phone',
    'high',
    'b0000000-0000-0000-0000-000000000005',
    'Phone +1-555-1005 created 5 requests within 24 hours.',
    NOW() - INTERVAL '2 days',
    false
),
(
    'f0000000-0000-0000-0000-000000000002',
    'unverified_hospital_request',
    'medium',
    'a0000000-0000-0000-0000-000000000004',
    'Riverside Community Hospital attempted a broadcast before verification.',
    NOW() - INTERVAL '1 day',
    false
)
ON CONFLICT DO NOTHING;
