
REVOKE EXECUTE ON FUNCTION public.has_role(UUID, public.app_role) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.has_role(UUID, public.app_role) TO service_role;

CREATE POLICY "No client access to bot_users" ON public.bot_users
  FOR ALL TO anon, authenticated USING (false) WITH CHECK (false);
CREATE POLICY "No client access to favorites" ON public.favorites
  FOR ALL TO anon, authenticated USING (false) WITH CHECK (false);
