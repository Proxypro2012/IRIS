-- IRIS demo seed data. Idempotent: fixed UUIDs + ON CONFLICT DO NOTHING.

-- Demo tenant. API key is fixed so the README quick-start can use it verbatim.
INSERT INTO tenants (id, name, api_key, plan, monthly_api_calls, monthly_call_minutes)
VALUES (
  'a0000000-0000-4000-8000-000000000001',
  'Acme Insurance Co',
  'iris_demo_b6d2f8e4a1c94a7d9e3f5b8c2d6e0a4f7b9c1d3e5f8a0b2c4d6e8f0a1b3c5d7',
  'growth',
  12450,
  3120
)
ON CONFLICT (id) DO NOTHING;

-- Demo properties across high-risk metros.
INSERT INTO properties (id, tenant_id, lat, lng, address, zip, owner_phone, home_value, car_value, ownership_type, risk_score)
VALUES
  ('b0000000-0000-4000-8000-000000000001', 'a0000000-0000-4000-8000-000000000001', 34.1478, -118.1445, '1200 E Colorado Blvd, Pasadena, CA', '91106', '+13105550101', 820000, 35000, 'owner', 81.2),
  ('b0000000-0000-4000-8000-000000000002', 'a0000000-0000-4000-8000-000000000001', 34.0522, -118.2437, '350 S Grand Ave, Los Angeles, CA', '90071', '+13105550102', 650000, 28000, 'owner', 78.4),
  ('b0000000-0000-4000-8000-000000000003', 'a0000000-0000-4000-8000-000000000001', 37.7749, -122.4194, '900 Market St, San Francisco, CA', '94102', '+14155550103', 1150000, 42000, 'owner', 74.9),
  ('b0000000-0000-4000-8000-000000000004', 'a0000000-0000-4000-8000-000000000001', 25.7617, -80.1918, '78 Biscayne Blvd, Miami, FL', '33132', '+13055550104', 540000, 31000, 'owner', 83.6),
  ('b0000000-0000-4000-8000-000000000005', 'a0000000-0000-4000-8000-000000000001', 29.7604, -95.3698, '500 Main St, Houston, TX', '77002', '+17135550105', 410000, 26000, 'owner', 76.1),
  ('b0000000-0000-4000-8000-000000000006', 'a0000000-0000-4000-8000-000000000001', 35.4676, -97.5164, '210 Robinson Ave, Oklahoma City, OK', '73102', '+14055550106', 285000, 22000, 'owner', 64.8),
  ('b0000000-0000-4000-8000-000000000007', 'a0000000-0000-4000-8000-000000000001', 47.6062, -122.3321, '1916 Pike Pl, Seattle, WA', '98101', '+12065550107', 890000, 38000, 'renter', 58.3),
  ('b0000000-0000-4000-8000-000000000008', 'a0000000-0000-4000-8000-000000000001', 29.9511, -90.0715, '600 Decatur St, New Orleans, LA', '70130', '+15045550108', 365000, 24000, 'owner', 79.7)
ON CONFLICT (id) DO NOTHING;

-- Demo events (recent window so the dashboard feed has content).
INSERT INTO events (id, source, event_type, magnitude, lat, lng, radius_miles, title, detected_at)
VALUES
  ('c0000000-0000-4000-8000-000000000001', 'usgs', 'earthquake', 5.8, 34.16, -118.13, 105, 'M 5.8 - 3km NE of Pasadena, CA', now() - interval '2 hours'),
  ('c0000000-0000-4000-8000-000000000002', 'nws', 'tornado', NULL, 35.47, -97.52, 25, 'Tornado Warning - Oklahoma County, OK', now() - interval '8 hours'),
  ('c0000000-0000-4000-8000-000000000003', 'calfire', 'wildfire', NULL, 34.21, -118.22, 18, 'Eaton Ridge Fire - 1,240 acres, 15% contained', now() - interval '1 day'),
  ('c0000000-0000-4000-8000-000000000004', 'noaa', 'flood', NULL, 29.76, -95.37, 40, 'Flash Flood Warning - Harris County, TX', now() - interval '2 days'),
  ('c0000000-0000-4000-8000-000000000005', 'noaa', 'hurricane', NULL, 25.9, -80.1, 150, 'Hurricane Warning - Southeast Florida Coast', now() - interval '5 days')
ON CONFLICT (id) DO NOTHING;

-- Demo calls.
INSERT INTO calls (id, tenant_id, property_id, event_id, phone_number, call_type, status, duration_seconds, transcript, structured_output, started_at, ended_at, created_at)
VALUES
  (
    'd0000000-0000-4000-8000-000000000001',
    'a0000000-0000-4000-8000-000000000001',
    'b0000000-0000-4000-8000-000000000001',
    'c0000000-0000-4000-8000-000000000001',
    '+13105550101', 'emergency_alert', 'completed', 142,
    E'IRIS: Hello, this is IRIS, an automated emergency alert system calling on behalf of Acme Insurance. Am I speaking with the resident at 1200 E Colorado Blvd?\nResident: Yes, this is them.\nIRIS: A magnitude 5.8 earthquake was detected 3 miles from your location. Your property is in the high-impact zone. The nearest evacuation shelter is Pasadena City College Gymnasium. Please check for gas leaks, stay away from damaged structures, and keep your phone charged. Would you like to be connected to emergency services?\nResident: No, we are okay. Thank you.\nIRIS: Understood. Stay safe, and a claims specialist will follow up shortly. Goodbye.',
    NULL,
    now() - interval '110 minutes', now() - interval '108 minutes', now() - interval '2 hours'
  ),
  (
    'd0000000-0000-4000-8000-000000000002',
    'a0000000-0000-4000-8000-000000000001',
    'b0000000-0000-4000-8000-000000000001',
    'c0000000-0000-4000-8000-000000000001',
    '+13105550101', 'claims_intake', 'completed', 384,
    E'IRIS: Hello, I''m IRIS from the claims response team... \nResident: The chimney cracked and two windows shattered in the living room. No injuries. We''re still in the house.\nIRIS: Understood. Have you taken photos of the damage?\nResident: Yes, about a dozen.\nIRIS: Perfect, those will support your claim...\n<claim>{"eventDescription":"M5.8 earthquake, strong shaking ~30 seconds","homeDamage":{"rooms":["living room"],"structural":["chimney crack"],"windows":2,"roof":false,"foundation":false},"vehicleDamage":[],"personalPropertyLosses":["television"],"habitability":"occupied","injuries":[],"stepsTaken":["photos taken"],"displaced":false}</claim>',
    '{"eventDescription":"M5.8 earthquake, strong shaking ~30 seconds","homeDamage":{"rooms":["living room"],"structural":["chimney crack"],"windows":2,"roof":false,"foundation":false},"vehicleDamage":[],"personalPropertyLosses":["television"],"habitability":"occupied","injuries":[],"stepsTaken":["photos taken"],"displaced":false}',
    now() - interval '95 minutes', now() - interval '89 minutes', now() - interval '100 minutes'
  ),
  (
    'd0000000-0000-4000-8000-000000000003',
    'a0000000-0000-4000-8000-000000000001',
    'b0000000-0000-4000-8000-000000000002',
    'c0000000-0000-4000-8000-000000000001',
    '+13105550102', 'check_in', 'completed', 96,
    E'IRIS: Hi, this is IRIS doing a quick welfare check following the recent earthquake near your home...\nResident: Everyone is safe, minor items fell off shelves. House is fine.\nIRIS: Glad to hear it. You may receive a follow-up call if anything changes. Take care.',
    '{"householdSafe":true,"structuralDamage":false,"needsAssistance":false,"reachableAtNumber":true}',
    now() - interval '80 minutes', now() - interval '78 minutes', now() - interval '85 minutes'
  ),
  (
    'd0000000-0000-4000-8000-000000000004',
    'a0000000-0000-4000-8000-000000000001',
    'b0000000-0000-4000-8000-000000000006',
    'c0000000-0000-4000-8000-000000000002',
    '+14055550106', 'emergency_alert', 'failed', NULL, NULL, NULL,
    NULL, NULL, now() - interval '7 hours'
  ),
  (
    'd0000000-0000-4000-8000-000000000005',
    'a0000000-0000-4000-8000-000000000001',
    'b0000000-0000-4000-8000-000000000005',
    'c0000000-0000-4000-8000-000000000004',
    '+17135550105', 'emergency_alert', 'completed', 118, NULL, NULL,
    now() - interval '47 hours', now() - interval '47 hours', now() - interval '2 days'
  )
ON CONFLICT (id) DO NOTHING;

-- Demo webhook endpoint.
INSERT INTO webhooks (id, tenant_id, url, events, secret, last_delivery_status, last_delivery_at)
VALUES (
  'e0000000-0000-4000-8000-000000000001',
  'a0000000-0000-4000-8000-000000000001',
  'https://hooks.acme-insurance.example/iris',
  ARRAY['event.detected', 'call.completed', 'claim.filed'],
  'whsec_demo_4f7b9c1d3e5f8a0b2c4d6e8f',
  '200 OK',
  now() - interval '2 hours'
)
ON CONFLICT (id) DO NOTHING;

-- 30 days of usage history for the dashboard chart.
INSERT INTO usage_daily (tenant_id, day, api_calls, call_minutes)
SELECT
  'a0000000-0000-4000-8000-000000000001',
  (CURRENT_DATE - offs),
  250 + (random() * 600)::INT,
  40 + (random() * 160)::INT
FROM generate_series(0, 29) AS offs
ON CONFLICT (tenant_id, day) DO NOTHING;
