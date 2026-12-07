CREATE TABLE IF NOT EXISTS public.elo_account_state (
  user_id text PRIMARY KEY,
  document jsonb NOT NULL CHECK (jsonb_typeof(document) = 'object'),
  revision integer NOT NULL DEFAULT 1 CHECK (revision > 0),
  updated_at timestamptz NOT NULL DEFAULT now()
);

COMMENT ON TABLE public.elo_account_state IS
  'Private Elo snapshots accessed by authenticated API only';

REVOKE ALL ON public.elo_account_state FROM PUBLIC;
