-- Run this once in Supabase Dashboard -> SQL Editor
-- Makes clicking an option in Practice 3x-5x faster by combining all checks,
-- insert, and streak update into 1 single database round-trip.

CREATE OR REPLACE FUNCTION public.submit_practice_answer(
  p_user_id uuid,
  p_question_id uuid,
  p_chosen text,
  p_today_ist date,
  p_start_utc timestamptz,
  p_end_utc timestamptz
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_user_exists boolean;
  v_q record;
  v_reset_at timestamptz;
  v_existing_chosen text;
  v_today_count int;
BEGIN
  SELECT EXISTS(SELECT 1 FROM users WHERE id = p_user_id) INTO v_user_exists;
  IF NOT v_user_exists THEN
    RETURN jsonb_build_object('ok', false, 'error', 'Please log in again.');
  END IF;

  SELECT id, subcategory_id, language, answer, explanation, source_line
  INTO v_q
  FROM questions
  WHERE id = p_question_id AND is_deleted = false;

  IF NOT FOUND THEN
    RETURN jsonb_build_object('ok', false, 'error', 'Not saved, tap to retry');
  END IF;

  SELECT reset_at
  INTO v_reset_at
  FROM resets
  WHERE user_id = p_user_id
    AND subcategory_id = v_q.subcategory_id
    AND language = v_q.language
  ORDER BY reset_at DESC
  LIMIT 1;

  SELECT chosen_option
  INTO v_existing_chosen
  FROM attempts
  WHERE user_id = p_user_id
    AND question_id = v_q.id
    AND (v_reset_at IS NULL OR created_at > v_reset_at)
  ORDER BY created_at ASC
  LIMIT 1;

  IF v_existing_chosen IS NOT NULL THEN
    RETURN jsonb_build_object(
      'ok', true,
      'chosen', v_existing_chosen,
      'isCorrect', v_existing_chosen = v_q.answer,
      'answer', v_q.answer,
      'explanation', v_q.explanation,
      'sourceLine', v_q.source_line
    );
  END IF;

  INSERT INTO attempts (user_id, question_id, chosen_option)
  VALUES (p_user_id, v_q.id, p_chosen);

  SELECT COUNT(DISTINCT question_id)::int
  INTO v_today_count
  FROM attempts
  WHERE user_id = p_user_id
    AND created_at >= p_start_utc
    AND created_at < p_end_utc;

  IF v_today_count >= 10 THEN
    INSERT INTO streak_days (user_id, streak_date, completed)
    VALUES (p_user_id, p_today_ist, true)
    ON CONFLICT (user_id, streak_date) DO UPDATE SET completed = true;
  END IF;

  RETURN jsonb_build_object(
    'ok', true,
    'chosen', p_chosen,
    'isCorrect', p_chosen = v_q.answer,
    'answer', v_q.answer,
    'explanation', v_q.explanation,
    'sourceLine', v_q.source_line,
    'todayCount', v_today_count
  );
END;
$$;

GRANT EXECUTE ON FUNCTION public.submit_practice_answer(uuid, uuid, text, date, timestamptz, timestamptz) TO service_role;
