-- Script to create test users for development
-- Run this after setting up the database

-- Note: You'll need to generate password hashes using the password-hash utility
-- Example: node -e "require('./src/utils/password-hash').hashPassword('password').then(console.log)"

-- Create test medical provider
INSERT INTO users (id, email, role, first_name, last_name, password_hash, active)
VALUES (
  '880e8400-e29b-41d4-a716-446655440003',
  'provider@lifepact.com',
  'medical_provider',
  'Jane',
  'Smith',
  '$2a$10$N9qo8uLOickgx2ZMRZoMyeIjZAgcfl7p92ldGxad68LJZdL17lhWy', -- password: 'password'
  true
) ON CONFLICT (email) DO NOTHING;

-- Create test wellness advisor
INSERT INTO users (id, email, role, first_name, last_name, password_hash, active)
VALUES (
  '660e8400-e29b-41d4-a716-446655440001',
  'advisor@lifepact.com',
  'wellness_advisor',
  'John',
  'Doe',
  '$2a$10$N9qo8uLOickgx2ZMRZoMyeIjZAgcfl7p92ldGxad68LJZdL17lhWy', -- password: 'password'
  true
) ON CONFLICT (email) DO NOTHING;

-- Create test patient
INSERT INTO users (id, email, role, first_name, last_name, password_hash, active)
VALUES (
  '550e8400-e29b-41d4-a716-446655440000',
  'patient@example.com',
  'patient',
  'Test',
  'Patient',
  '$2a$10$N9qo8uLOickgx2ZMRZoMyeIjZAgcfl7p92ldGxad68LJZdL17lhWy', -- password: 'password'
  true
) ON CONFLICT (email) DO NOTHING;

-- Create patient record
INSERT INTO patients (id, user_id, date_of_birth)
VALUES (
  '550e8400-e29b-41d4-a716-446655440000',
  '550e8400-e29b-41d4-a716-446655440000',
  '1980-01-01'
) ON CONFLICT (id) DO NOTHING;

-- Verify users were created
SELECT id, email, role, first_name, last_name, active FROM users WHERE email IN (
  'provider@lifepact.com',
  'advisor@lifepact.com',
  'patient@example.com'
);
