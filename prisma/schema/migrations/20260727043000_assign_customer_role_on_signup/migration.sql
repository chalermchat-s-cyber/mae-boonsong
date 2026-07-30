-- Every public Auth signup receives the non-privileged customer role.
CREATE OR REPLACE FUNCTION private.handle_new_user()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
BEGIN
  INSERT INTO public.profiles (
    id, email, display_name, auth_provider, last_login_at
  )
  VALUES (
    NEW.id,
    NEW.email,
    COALESCE(NEW.raw_user_meta_data ->> 'display_name', ''),
    NEW.raw_app_meta_data ->> 'provider',
    NEW.last_sign_in_at
  )
  ON CONFLICT (id) DO UPDATE SET
    email = EXCLUDED.email,
    auth_provider = EXCLUDED.auth_provider,
    last_login_at = EXCLUDED.last_login_at;

  INSERT INTO public.user_roles (user_id, role_id)
  SELECT NEW.id, roles.id
  FROM public.roles
  WHERE roles.key = 'customer'
    AND roles.active = true
  ON CONFLICT (user_id, role_id) DO NOTHING;

  RETURN NEW;
END;
$$;

REVOKE ALL ON FUNCTION private.handle_new_user()
  FROM PUBLIC, anon, authenticated;

-- Repair existing registered profiles that were created before role assignment.
INSERT INTO public.user_roles (user_id, role_id)
SELECT profiles.id, roles.id
FROM public.profiles AS profiles
CROSS JOIN public.roles AS roles
WHERE roles.key = 'customer'
  AND roles.active = true
  AND NOT EXISTS (
    SELECT 1
    FROM public.user_roles
    WHERE user_roles.user_id = profiles.id
  )
ON CONFLICT (user_id, role_id) DO NOTHING;
