-- ==============================================================================
-- OGSOREG DATABASE SCHEMA MIGRATION 007
-- Secure Hidden Winners, Per-Period Publication Control (LOCKED / UNLOCKED),
-- Strict Row Level Security (RLS), and Super Admin Audit Logging
-- ==============================================================================

-- 1. ENSURE COMPETITION PERIODS TABLE EXISTS & ADD PUBLICATION CONTROL COLUMNS
CREATE TABLE IF NOT EXISTS public.competition_periods (
    id TEXT PRIMARY KEY,
    name TEXT NOT NULL,
    slug TEXT NOT NULL,
    year INTEGER NOT NULL,
    description TEXT DEFAULT '',
    status TEXT NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'completed', 'archived')),
    start_date TIMESTAMPTZ,
    end_date TIMESTAMPTZ,
    is_published BOOLEAN DEFAULT true,
    publish_finalists BOOLEAN DEFAULT true,
    publish_champions BOOLEAN DEFAULT false,
    winner_reveal_status TEXT NOT NULL DEFAULT 'LOCKED' CHECK (winner_reveal_status IN ('LOCKED', 'UNLOCKED')),
    winner_unlocked_at TIMESTAMPTZ,
    winner_unlocked_by TEXT,
    winner_locked_at TIMESTAMPTZ,
    winner_locked_by TEXT,
    total_winners INTEGER DEFAULT 0,
    total_participants INTEGER DEFAULT 0,
    created_at TIMESTAMPTZ DEFAULT NOW() NOT NULL,
    updated_at TIMESTAMPTZ DEFAULT NOW() NOT NULL
);

ALTER TABLE public.competition_periods
    ADD COLUMN IF NOT EXISTS publish_finalists BOOLEAN DEFAULT true,
    ADD COLUMN IF NOT EXISTS publish_champions BOOLEAN DEFAULT false,
    ADD COLUMN IF NOT EXISTS winner_reveal_status TEXT NOT NULL DEFAULT 'LOCKED',
    ADD COLUMN IF NOT EXISTS winner_unlocked_at TIMESTAMPTZ,
    ADD COLUMN IF NOT EXISTS winner_unlocked_by TEXT,
    ADD COLUMN IF NOT EXISTS winner_locked_at TIMESTAMPTZ,
    ADD COLUMN IF NOT EXISTS winner_locked_by TEXT;

DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1
        FROM pg_constraint
        WHERE conname = 'chk_competition_periods_winner_reveal_status'
    ) THEN
        ALTER TABLE public.competition_periods
            ADD CONSTRAINT chk_competition_periods_winner_reveal_status
            CHECK (winner_reveal_status IN ('LOCKED', 'UNLOCKED'));
    END IF;
END $$;

-- Only the newest season defaults to LOCKED; all earlier seasons default to UNLOCKED
WITH newest_period AS (
    SELECT id
    FROM public.competition_periods
    ORDER BY year DESC, start_date DESC NULLS LAST, created_at DESC
    LIMIT 1
)
UPDATE public.competition_periods cp
SET
    winner_reveal_status = CASE
        WHEN cp.id = (SELECT id FROM newest_period) THEN 'LOCKED'
        ELSE 'UNLOCKED'
    END,
    publish_champions = CASE
        WHEN cp.id = (SELECT id FROM newest_period) THEN false
        ELSE true
    END
WHERE cp.winner_locked_by IS NULL AND cp.winner_unlocked_by IS NULL;

-- 2. ENSURE COMPETITION WINNERS TABLE EXISTS
CREATE TABLE IF NOT EXISTS public.competition_winners (
    id TEXT PRIMARY KEY,
    period_id TEXT NOT NULL,
    student_id TEXT,
    student_name TEXT NOT NULL,
    campus TEXT NOT NULL,
    category TEXT NOT NULL,
    award TEXT NOT NULL,
    rank INTEGER NOT NULL DEFAULT 999,
    score NUMERIC(5,2),
    notes TEXT,
    created_at TIMESTAMPTZ DEFAULT NOW() NOT NULL,
    updated_at TIMESTAMPTZ DEFAULT NOW() NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_winners_period_id ON public.competition_winners(period_id);
CREATE INDEX IF NOT EXISTS idx_winners_campus ON public.competition_winners(campus);
CREATE INDEX IF NOT EXISTS idx_winners_category ON public.competition_winners(category);

-- 3. ENSURE COMPETITION RESULTS TABLE EXISTS
CREATE TABLE IF NOT EXISTS public.competition_results (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    student_id UUID NOT NULL REFERENCES public.students(id) ON DELETE CASCADE,
    period_id TEXT NOT NULL REFERENCES public.competition_periods(id) ON DELETE CASCADE,
    result_status TEXT NOT NULL CHECK (result_status IN ('peserta', 'finalis', 'juara')),
    is_finalist BOOLEAN NOT NULL DEFAULT false,
    is_champion BOOLEAN NOT NULL DEFAULT false,
    champion_rank INTEGER,
    award_category TEXT,
    result_notes TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now()),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now()),
    updated_by TEXT,
    CONSTRAINT uq_student_period UNIQUE (student_id, period_id)
);

-- 4. AUDIT LOG TABLE FOR WINNER PUBLICATION STATE CHANGES
CREATE TABLE IF NOT EXISTS public.winner_publication_audit_logs (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    period_id TEXT NOT NULL REFERENCES public.competition_periods(id) ON DELETE CASCADE,
    action TEXT NOT NULL CHECK (action IN ('LOCK', 'UNLOCK')),
    previous_status TEXT NOT NULL CHECK (previous_status IN ('LOCKED', 'UNLOCKED')),
    new_status TEXT NOT NULL CHECK (new_status IN ('LOCKED', 'UNLOCKED')),
    actor_auth_user_id UUID REFERENCES auth.users(id) ON DELETE SET NULL,
    actor_username TEXT NOT NULL,
    actor_email TEXT,
    actor_role TEXT NOT NULL DEFAULT 'super_admin',
    reason TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);

CREATE INDEX IF NOT EXISTS idx_winner_pub_audit_period ON public.winner_publication_audit_logs(period_id, created_at DESC);

ALTER TABLE public.winner_publication_audit_logs ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Super Admin can view winner publication audit logs" ON public.winner_publication_audit_logs;
CREATE POLICY "Super Admin can view winner publication audit logs"
    ON public.winner_publication_audit_logs
    FOR SELECT
    TO authenticated
    USING (public.is_current_user_super_admin());

-- No direct INSERT/UPDATE/DELETE policies on audit logs:
-- Only the SECURITY DEFINER RPC set_period_winner_reveal_status() may insert audit records.

-- 5. STRICT RLS ON COMPETITION_PERIODS
ALTER TABLE public.competition_periods ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Public select competition_periods" ON public.competition_periods;
DROP POLICY IF EXISTS "Public insert competition_periods" ON public.competition_periods;
DROP POLICY IF EXISTS "Public update competition_periods" ON public.competition_periods;
DROP POLICY IF EXISTS "Public delete competition_periods" ON public.competition_periods;
DROP POLICY IF EXISTS "Anyone can read competition periods metadata" ON public.competition_periods;
DROP POLICY IF EXISTS "Only Super Admin can manage competition periods" ON public.competition_periods;

CREATE POLICY "Anyone can read competition periods metadata"
    ON public.competition_periods
    FOR SELECT
    TO anon, authenticated
    USING (true);

CREATE POLICY "Only Super Admin can insert competition periods"
    ON public.competition_periods
    FOR INSERT
    TO authenticated
    WITH CHECK (public.is_current_user_super_admin());

CREATE POLICY "Only Super Admin can update competition periods"
    ON public.competition_periods
    FOR UPDATE
    TO authenticated
    USING (public.is_current_user_super_admin())
    WITH CHECK (public.is_current_user_super_admin());

CREATE POLICY "Only Super Admin can delete competition periods"
    ON public.competition_periods
    FOR DELETE
    TO authenticated
    USING (public.is_current_user_super_admin());

-- 6. STRICT RLS ON COMPETITION_WINNERS (CRITICAL: BLOCKS LOCKED WINNERS FROM PUBLIC)
ALTER TABLE public.competition_winners ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Public select competition_winners" ON public.competition_winners;
DROP POLICY IF EXISTS "Public insert competition_winners" ON public.competition_winners;
DROP POLICY IF EXISTS "Public update competition_winners" ON public.competition_winners;
DROP POLICY IF EXISTS "Public delete competition_winners" ON public.competition_winners;
DROP POLICY IF EXISTS "Public reads unlocked winners only; admins read authorized winners" ON public.competition_winners;
DROP POLICY IF EXISTS "Authorized admins insert competition_winners" ON public.competition_winners;
DROP POLICY IF EXISTS "Authorized admins update competition_winners" ON public.competition_winners;
DROP POLICY IF EXISTS "Authorized admins delete competition_winners" ON public.competition_winners;

CREATE POLICY "Public reads unlocked winners only; admins read authorized winners"
    ON public.competition_winners
    FOR SELECT
    TO anon, authenticated
    USING (
        public.is_current_user_super_admin()
        OR (
            public.get_current_user_role() = 'campus_admin'
            AND campus = public.get_current_user_campus()
        )
        OR EXISTS (
            SELECT 1
            FROM public.competition_periods cp
            WHERE cp.id = competition_winners.period_id
              AND cp.winner_reveal_status = 'UNLOCKED'
        )
    );

CREATE POLICY "Authorized admins insert competition_winners"
    ON public.competition_winners
    FOR INSERT
    TO authenticated
    WITH CHECK (
        public.is_current_user_super_admin()
        OR (
            public.get_current_user_role() = 'campus_admin'
            AND campus = public.get_current_user_campus()
        )
    );

CREATE POLICY "Authorized admins update competition_winners"
    ON public.competition_winners
    FOR UPDATE
    TO authenticated
    USING (
        public.is_current_user_super_admin()
        OR (
            public.get_current_user_role() = 'campus_admin'
            AND campus = public.get_current_user_campus()
        )
    )
    WITH CHECK (
        public.is_current_user_super_admin()
        OR (
            public.get_current_user_role() = 'campus_admin'
            AND campus = public.get_current_user_campus()
        )
    );

CREATE POLICY "Authorized admins delete competition_winners"
    ON public.competition_winners
    FOR DELETE
    TO authenticated
    USING (
        public.is_current_user_super_admin()
        OR (
            public.get_current_user_role() = 'campus_admin'
            AND campus = public.get_current_user_campus()
        )
    );

-- 7. STRICT RLS ON COMPETITION_RESULTS (PREVENT CHAMPION LEAKAGE WHEN LOCKED)
ALTER TABLE public.competition_results ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Allow public read access to competition results" ON public.competition_results;
DROP POLICY IF EXISTS "Allow authenticated users full access to competition results" ON public.competition_results;
DROP POLICY IF EXISTS "Public reads unlocked results only; admins read authorized results" ON public.competition_results;
DROP POLICY IF EXISTS "Authorized admins manage competition_results" ON public.competition_results;

CREATE POLICY "Public reads unlocked results only; admins read authorized results"
    ON public.competition_results
    FOR SELECT
    TO anon, authenticated
    USING (
        public.is_current_user_super_admin()
        OR (
            public.get_current_user_role() = 'campus_admin'
            AND EXISTS (
                SELECT 1 FROM public.students s
                WHERE s.id = competition_results.student_id
                  AND s.kampus = public.get_current_user_campus()
            )
        )
        OR (
            is_champion = false
            OR EXISTS (
                SELECT 1
                FROM public.competition_periods cp
                WHERE cp.id = competition_results.period_id
                  AND cp.winner_reveal_status = 'UNLOCKED'
            )
        )
    );

CREATE POLICY "Authorized admins insert competition_results"
    ON public.competition_results
    FOR INSERT
    TO authenticated
    WITH CHECK (
        public.is_current_user_super_admin()
        OR (
            public.get_current_user_role() = 'campus_admin'
            AND EXISTS (
                SELECT 1 FROM public.students s
                WHERE s.id = competition_results.student_id
                  AND s.kampus = public.get_current_user_campus()
            )
        )
    );

CREATE POLICY "Authorized admins update competition_results"
    ON public.competition_results
    FOR UPDATE
    TO authenticated
    USING (
        public.is_current_user_super_admin()
        OR (
            public.get_current_user_role() = 'campus_admin'
            AND EXISTS (
                SELECT 1 FROM public.students s
                WHERE s.id = competition_results.student_id
                  AND s.kampus = public.get_current_user_campus()
            )
        )
    )
    WITH CHECK (
        public.is_current_user_super_admin()
        OR (
            public.get_current_user_role() = 'campus_admin'
            AND EXISTS (
                SELECT 1 FROM public.students s
                WHERE s.id = competition_results.student_id
                  AND s.kampus = public.get_current_user_campus()
            )
        )
    );

CREATE POLICY "Authorized admins delete competition_results"
    ON public.competition_results
    FOR DELETE
    TO authenticated
    USING (
        public.is_current_user_super_admin()
        OR (
            public.get_current_user_role() = 'campus_admin'
            AND EXISTS (
                SELECT 1 FROM public.students s
                WHERE s.id = competition_results.student_id
                  AND s.kampus = public.get_current_user_campus()
            )
        )
    );

-- 8. SERVER-SIDE RPC FOR SUPER_ADMIN-ONLY LOCK / UNLOCK WITH AUDIT LOGGING
CREATE OR REPLACE FUNCTION public.set_period_winner_reveal_status(
    p_period_id TEXT,
    p_new_status TEXT,
    p_reason TEXT DEFAULT NULL
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
    v_is_super BOOLEAN;
    v_actor_username TEXT;
    v_actor_email TEXT;
    v_prev_status TEXT;
    v_action TEXT;
    v_audit_id UUID;
BEGIN
    v_is_super := public.is_current_user_super_admin();
    IF NOT v_is_super THEN
        RAISE EXCEPTION 'FORBIDDEN: Only SUPER_ADMIN can lock or unlock winner announcements.';
    END IF;

    IF p_new_status NOT IN ('LOCKED', 'UNLOCKED') THEN
        RAISE EXCEPTION 'INVALID_STATUS: Status must be LOCKED or UNLOCKED.';
    END IF;

    SELECT username, email
    INTO v_actor_username, v_actor_email
    FROM public.user_profiles
    WHERE auth_user_id = auth.uid()
    LIMIT 1;

    IF v_actor_username IS NULL THEN
        v_actor_username := 'super_admin';
    END IF;

    SELECT winner_reveal_status
    INTO v_prev_status
    FROM public.competition_periods
    WHERE id = p_period_id
    FOR UPDATE;

    IF v_prev_status IS NULL THEN
        RAISE EXCEPTION 'NOT_FOUND: Period % does not exist.', p_period_id;
    END IF;

    v_action := CASE WHEN p_new_status = 'UNLOCKED' THEN 'UNLOCK' ELSE 'LOCK' END;

    UPDATE public.competition_periods
    SET
        winner_reveal_status = p_new_status,
        publish_champions = (p_new_status = 'UNLOCKED'),
        winner_unlocked_at = CASE WHEN p_new_status = 'UNLOCKED' THEN NOW() ELSE winner_unlocked_at END,
        winner_unlocked_by = CASE WHEN p_new_status = 'UNLOCKED' THEN v_actor_username ELSE winner_unlocked_by END,
        winner_locked_at = CASE WHEN p_new_status = 'LOCKED' THEN NOW() ELSE winner_locked_at END,
        winner_locked_by = CASE WHEN p_new_status = 'LOCKED' THEN v_actor_username ELSE winner_locked_by END,
        updated_at = NOW()
    WHERE id = p_period_id;

    INSERT INTO public.winner_publication_audit_logs (
        period_id,
        action,
        previous_status,
        new_status,
        actor_auth_user_id,
        actor_username,
        actor_email,
        actor_role,
        reason
    ) VALUES (
        p_period_id,
        v_action,
        v_prev_status,
        p_new_status,
        auth.uid(),
        v_actor_username,
        v_actor_email,
        'super_admin',
        p_reason
    )
    RETURNING id INTO v_audit_id;

    RETURN jsonb_build_object(
        'period_id', p_period_id,
        'previous_status', v_prev_status,
        'new_status', p_new_status,
        'action', v_action,
        'actor_username', v_actor_username,
        'audit_id', v_audit_id
    );
END;
$$;

-- 9. SAFE PUBLIC RPC TO FETCH ONLY UNLOCKED WINNERS (NEVER RETURNS LOCKED WINNERS)
CREATE OR REPLACE FUNCTION public.get_public_period_winners(p_period_id TEXT)
RETURNS TABLE (
    id TEXT,
    period_id TEXT,
    student_name TEXT,
    campus TEXT,
    category TEXT,
    award TEXT,
    rank INTEGER,
    score NUMERIC,
    jenjang TEXT,
    created_at TIMESTAMPTZ
)
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
    SELECT
        w.id,
        w.period_id,
        w.student_name,
        w.campus,
        w.category,
        w.award,
        w.rank,
        w.score,
        NULLIF((COALESCE(NULLIF(w.notes, ''), '{}')::jsonb)->>'jenjang', '') AS jenjang,
        w.created_at
    FROM public.competition_winners w
    INNER JOIN public.competition_periods cp ON cp.id = w.period_id
    WHERE w.period_id = p_period_id
      AND cp.winner_reveal_status = 'UNLOCKED'
    ORDER BY w.rank ASC, w.category ASC, w.student_name ASC;
$$;
