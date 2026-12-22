WITH invited_members AS (
  SELECT DISTINCT ON (m.user_id) m.user_id, m.household_id
  FROM household_members m
  JOIN household_invitations i ON i.household_id = m.household_id
    AND i.accepted_by_user_id = m.user_id
  WHERE m.role = 'member' AND i.accepted_at IS NOT NULL
  ORDER BY m.user_id, i.accepted_at DESC, m.household_id
)
UPDATE users u
SET default_household_id = m.household_id, updated_at = now()
FROM invited_members m
WHERE u.id = m.user_id
  AND u.default_household_id IS DISTINCT FROM m.household_id;
