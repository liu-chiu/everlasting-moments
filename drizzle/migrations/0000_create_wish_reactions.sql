CREATE TABLE public.wish_reactions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  wish_key TEXT NOT NULL CHECK (char_length(wish_key) BETWEEN 1 AND 120),
  emoji TEXT NOT NULL CHECK (emoji IN ('heart', 'cheers', 'touched', 'bouquet')),
  visitor_id TEXT NOT NULL CHECK (char_length(visitor_id) BETWEEN 8 AND 80),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (wish_key, emoji, visitor_id)
);

CREATE INDEX idx_wish_reactions_wish_key ON public.wish_reactions (wish_key);

GRANT ALL ON public.wish_reactions TO service_role;

ALTER TABLE public.wish_reactions ENABLE ROW LEVEL SECURITY;

CREATE OR REPLACE FUNCTION public.get_wish_reaction_summary(p_visitor_id TEXT DEFAULT NULL)
RETURNS TABLE (
  wish_key TEXT,
  emoji TEXT,
  reaction_count BIGINT,
  reacted_by_me BOOLEAN
)
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT
    wr.wish_key,
    wr.emoji,
    COUNT(*)::BIGINT AS reaction_count,
    COALESCE(BOOL_OR(p_visitor_id IS NOT NULL AND wr.visitor_id = p_visitor_id), false) AS reacted_by_me
  FROM public.wish_reactions wr
  GROUP BY wr.wish_key, wr.emoji;
$$;

CREATE OR REPLACE FUNCTION public.toggle_wish_reaction(
  p_wish_key TEXT,
  p_emoji TEXT,
  p_visitor_id TEXT
)
RETURNS TABLE (
  reacted BOOLEAN,
  reaction_count BIGINT
)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_key TEXT := trim(COALESCE(p_wish_key, ''));
  v_visitor TEXT := trim(COALESCE(p_visitor_id, ''));
  v_reacted BOOLEAN;
  v_count BIGINT;
BEGIN
  IF char_length(v_key) < 1 OR char_length(v_key) > 120 THEN
    RAISE EXCEPTION 'Invalid wish key';
  END IF;

  IF p_emoji NOT IN ('heart', 'cheers', 'touched', 'bouquet') THEN
    RAISE EXCEPTION 'Invalid reaction emoji';
  END IF;

  IF char_length(v_visitor) < 8 OR char_length(v_visitor) > 80 THEN
    RAISE EXCEPTION 'Invalid visitor id';
  END IF;

  DELETE FROM public.wish_reactions
  WHERE wish_key = v_key
    AND emoji = p_emoji
    AND visitor_id = v_visitor;

  IF FOUND THEN
    v_reacted := false;
  ELSE
    INSERT INTO public.wish_reactions (wish_key, emoji, visitor_id)
    VALUES (v_key, p_emoji, v_visitor)
    ON CONFLICT (wish_key, emoji, visitor_id) DO NOTHING;
    v_reacted := true;
  END IF;

  SELECT COUNT(*)::BIGINT
  INTO v_count
  FROM public.wish_reactions
  WHERE wish_key = v_key
    AND emoji = p_emoji;

  RETURN QUERY SELECT v_reacted, v_count;
END;
$$;

REVOKE ALL ON FUNCTION public.get_wish_reaction_summary(TEXT) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.get_wish_reaction_summary(TEXT) TO anon, authenticated, service_role;

REVOKE ALL ON FUNCTION public.toggle_wish_reaction(TEXT, TEXT, TEXT) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.toggle_wish_reaction(TEXT, TEXT, TEXT) TO anon, authenticated, service_role;