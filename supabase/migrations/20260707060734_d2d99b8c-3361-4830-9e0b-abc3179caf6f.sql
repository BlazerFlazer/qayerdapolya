
CREATE TYPE public.suggestion_status AS ENUM ('pending','in_progress','accepted','declined');

CREATE TABLE public.venue_suggestions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  submitted_by uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  category public.venue_category NOT NULL,
  name text NOT NULL,
  city text NOT NULL,
  address text NOT NULL,
  phone text NOT NULL,
  price text,
  description text,
  status public.suggestion_status NOT NULL DEFAULT 'pending',
  admin_notes text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT venue_suggestions_name_len CHECK (char_length(name) BETWEEN 2 AND 120),
  CONSTRAINT venue_suggestions_city_len CHECK (char_length(city) BETWEEN 2 AND 80),
  CONSTRAINT venue_suggestions_address_len CHECK (char_length(address) BETWEEN 4 AND 240),
  CONSTRAINT venue_suggestions_phone_len CHECK (char_length(phone) BETWEEN 5 AND 40),
  CONSTRAINT venue_suggestions_price_len CHECK (price IS NULL OR char_length(price) <= 80),
  CONSTRAINT venue_suggestions_desc_len CHECK (description IS NULL OR char_length(description) <= 2000),
  CONSTRAINT venue_suggestions_notes_len CHECK (admin_notes IS NULL OR char_length(admin_notes) <= 2000)
);

CREATE INDEX venue_suggestions_submitter_idx ON public.venue_suggestions(submitted_by, created_at DESC);
CREATE INDEX venue_suggestions_status_idx ON public.venue_suggestions(status, created_at DESC);

GRANT SELECT, INSERT ON public.venue_suggestions TO authenticated;
GRANT UPDATE (status, admin_notes, updated_at) ON public.venue_suggestions TO authenticated;
GRANT ALL ON public.venue_suggestions TO service_role;

ALTER TABLE public.venue_suggestions ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can insert own suggestions"
  ON public.venue_suggestions FOR INSERT TO authenticated
  WITH CHECK (auth.uid() = submitted_by);

CREATE POLICY "Users can view own suggestions"
  ON public.venue_suggestions FOR SELECT TO authenticated
  USING (auth.uid() = submitted_by OR public.has_role(auth.uid(), 'admin'));

CREATE POLICY "Admins can update suggestions"
  ON public.venue_suggestions FOR UPDATE TO authenticated
  USING (public.has_role(auth.uid(), 'admin'))
  WITH CHECK (public.has_role(auth.uid(), 'admin'));

CREATE POLICY "Admins can delete suggestions"
  ON public.venue_suggestions FOR DELETE TO authenticated
  USING (public.has_role(auth.uid(), 'admin'));

-- Anti-spam: enforce max 5 suggestions per user per hour
CREATE OR REPLACE FUNCTION public.enforce_suggestion_rate_limit()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  recent_count int;
BEGIN
  SELECT count(*) INTO recent_count
  FROM public.venue_suggestions
  WHERE submitted_by = NEW.submitted_by
    AND created_at > now() - interval '1 hour';
  IF recent_count >= 5 THEN
    RAISE EXCEPTION 'Rate limit: max 5 suggestions per hour. Try again later.'
      USING ERRCODE = 'check_violation';
  END IF;
  RETURN NEW;
END;
$$;

CREATE TRIGGER venue_suggestions_rate_limit
  BEFORE INSERT ON public.venue_suggestions
  FOR EACH ROW EXECUTE FUNCTION public.enforce_suggestion_rate_limit();

CREATE TRIGGER venue_suggestions_updated_at
  BEFORE UPDATE ON public.venue_suggestions
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();
