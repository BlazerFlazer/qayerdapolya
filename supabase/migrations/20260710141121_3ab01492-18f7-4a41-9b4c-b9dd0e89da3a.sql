
CREATE TABLE public.matches (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  host_kind TEXT NOT NULL CHECK (host_kind IN ('bot','web')),
  host_telegram_id BIGINT,
  host_user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
  host_name TEXT NOT NULL,
  venue_id UUID REFERENCES public.venues(id) ON DELETE SET NULL,
  category venue_category NOT NULL,
  city TEXT NOT NULL,
  scheduled_at TIMESTAMPTZ NOT NULL,
  players_needed INT NOT NULL CHECK (players_needed BETWEEN 1 AND 20),
  notes TEXT,
  contact TEXT,
  status TEXT NOT NULL DEFAULT 'open' CHECK (status IN ('open','full','cancelled','done')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  CHECK ((host_kind = 'bot' AND host_telegram_id IS NOT NULL) OR (host_kind = 'web' AND host_user_id IS NOT NULL))
);

CREATE INDEX idx_matches_open ON public.matches (scheduled_at) WHERE status = 'open';
CREATE INDEX idx_matches_city ON public.matches (city);

GRANT SELECT ON public.matches TO anon;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.matches TO authenticated;
GRANT ALL ON public.matches TO service_role;

ALTER TABLE public.matches ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Anyone can view open upcoming matches"
  ON public.matches FOR SELECT
  USING (status = 'open' AND scheduled_at > now());

CREATE POLICY "Hosts can view own matches"
  ON public.matches FOR SELECT
  TO authenticated
  USING (host_user_id = auth.uid());

CREATE POLICY "Authenticated users can create web matches"
  ON public.matches FOR INSERT
  TO authenticated
  WITH CHECK (host_kind = 'web' AND host_user_id = auth.uid());

CREATE POLICY "Hosts can update own matches"
  ON public.matches FOR UPDATE
  TO authenticated
  USING (host_user_id = auth.uid())
  WITH CHECK (host_user_id = auth.uid());

CREATE POLICY "Hosts can delete own matches"
  ON public.matches FOR DELETE
  TO authenticated
  USING (host_user_id = auth.uid());

CREATE TRIGGER update_matches_updated_at
  BEFORE UPDATE ON public.matches
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

CREATE TABLE public.match_participants (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  match_id UUID NOT NULL REFERENCES public.matches(id) ON DELETE CASCADE,
  participant_kind TEXT NOT NULL CHECK (participant_kind IN ('bot','web')),
  telegram_id BIGINT,
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
  display_name TEXT NOT NULL,
  joined_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  CHECK ((participant_kind = 'bot' AND telegram_id IS NOT NULL) OR (participant_kind = 'web' AND user_id IS NOT NULL))
);

CREATE UNIQUE INDEX ux_match_participants_web ON public.match_participants (match_id, user_id) WHERE user_id IS NOT NULL;
CREATE UNIQUE INDEX ux_match_participants_bot ON public.match_participants (match_id, telegram_id) WHERE telegram_id IS NOT NULL;

GRANT SELECT ON public.match_participants TO anon;
GRANT SELECT, INSERT, DELETE ON public.match_participants TO authenticated;
GRANT ALL ON public.match_participants TO service_role;

ALTER TABLE public.match_participants ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Anyone can view participants of visible matches"
  ON public.match_participants FOR SELECT
  USING (true);

CREATE POLICY "Users can join as themselves"
  ON public.match_participants FOR INSERT
  TO authenticated
  WITH CHECK (participant_kind = 'web' AND user_id = auth.uid());

CREATE POLICY "Users can leave own row"
  ON public.match_participants FOR DELETE
  TO authenticated
  USING (user_id = auth.uid());
