-- Sorts after R__seed_roles and R__seed_sample_data, so the roles and the
-- "Downtown Theater" venue already exist when this runs.
INSERT INTO users (id, email, display_name, created_at)
VALUES ('00000000-0000-0000-0000-000000000002', 'allroles@example.com', 'All Roles User', NOW())
ON CONFLICT (email) DO NOTHING;

-- Global USER and ADMIN roles (venue_id is NULL). NULLs never collide in the
-- unique constraint, so guard with NOT EXISTS to keep reruns idempotent.
INSERT INTO user_roles (user_id, role_id)
SELECT u.id, r.id
FROM users u, roles r
WHERE u.email = 'allroles@example.com'
  AND r.name IN ('ROLE_USER', 'ROLE_ADMIN')
  AND NOT EXISTS (
      SELECT 1 FROM user_roles ur
      WHERE ur.user_id = u.id AND ur.role_id = r.id AND ur.venue_id IS NULL
  );

-- MANAGER role scoped to the Downtown Theater venue only.
INSERT INTO user_roles (user_id, role_id, venue_id)
SELECT u.id, r.id, v.id
FROM users u, roles r, venues v
WHERE u.email = 'allroles@example.com'
  AND r.name = 'ROLE_MANAGER'
  AND v.name = 'Downtown Theater'
ON CONFLICT DO NOTHING;
