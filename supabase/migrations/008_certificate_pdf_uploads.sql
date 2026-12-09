-- ==============================================================================
-- OGSOREG DATABASE SCHEMA MIGRATION 008
-- Certificate PDF Uploads (Super Admin Upload -> Campus Admin Download)
-- Private Supabase Storage Bucket + Strict Campus-Isolated RLS
-- ==============================================================================

-- 1. EXTEND COMPETITION_CERTIFICATES TABLE WITH PDF METADATA
ALTER TABLE public.competition_certificates
    ADD COLUMN IF NOT EXISTS jenjang TEXT,
    ADD COLUMN IF NOT EXISTS verification_code TEXT,
    ADD COLUMN IF NOT EXISTS is_published BOOLEAN DEFAULT true,
    ADD COLUMN IF NOT EXISTS is_revoked BOOLEAN DEFAULT false,
    ADD COLUMN IF NOT EXISTS pdf_url TEXT,
    ADD COLUMN IF NOT EXISTS pdf_storage_path TEXT,
    ADD COLUMN IF NOT EXISTS pdf_file_name TEXT,
    ADD COLUMN IF NOT EXISTS pdf_file_size BIGINT,
    ADD COLUMN IF NOT EXISTS uploaded_by TEXT,
    ADD COLUMN IF NOT EXISTS uploaded_at TIMESTAMPTZ;

CREATE INDEX IF NOT EXISTS idx_certificates_campus ON public.competition_certificates(campus);
CREATE INDEX IF NOT EXISTS idx_certificates_type ON public.competition_certificates(type);

-- 2. STRICT RLS ON COMPETITION_CERTIFICATES
-- Super Admin: full access (upload, edit, delete, view all)
-- Campus Admin: SELECT only certificates belonging to their own campus
ALTER TABLE public.competition_certificates ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Public select competition_certificates" ON public.competition_certificates;
DROP POLICY IF EXISTS "Public insert competition_certificates" ON public.competition_certificates;
DROP POLICY IF EXISTS "Public update competition_certificates" ON public.competition_certificates;
DROP POLICY IF EXISTS "Public delete competition_certificates" ON public.competition_certificates;
DROP POLICY IF EXISTS "Admins view authorized certificates; public verify by code" ON public.competition_certificates;
DROP POLICY IF EXISTS "Only Super Admin can insert certificates" ON public.competition_certificates;
DROP POLICY IF EXISTS "Only Super Admin can update certificates" ON public.competition_certificates;
DROP POLICY IF EXISTS "Only Super Admin can delete certificates" ON public.competition_certificates;

CREATE POLICY "Admins view authorized certificates"
    ON public.competition_certificates
    FOR SELECT
    TO authenticated
    USING (
        public.is_current_user_super_admin()
        OR (
            public.get_current_user_role() = 'campus_admin'
            AND campus = public.get_current_user_campus()
        )
    );

CREATE POLICY "Only Super Admin can insert certificates"
    ON public.competition_certificates
    FOR INSERT
    TO authenticated
    WITH CHECK (public.is_current_user_super_admin());

CREATE POLICY "Only Super Admin can update certificates"
    ON public.competition_certificates
    FOR UPDATE
    TO authenticated
    USING (public.is_current_user_super_admin())
    WITH CHECK (public.is_current_user_super_admin());

CREATE POLICY "Only Super Admin can delete certificates"
    ON public.competition_certificates
    FOR DELETE
    TO authenticated
    USING (public.is_current_user_super_admin());

-- 3. PRIVATE SUPABASE STORAGE BUCKET FOR CERTIFICATE PDFS
INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES (
    'certificates',
    'certificates',
    false,
    15728640, -- 15 MB
    ARRAY['application/pdf']::text[]
)
ON CONFLICT (id) DO UPDATE
SET
    public = false,
    file_size_limit = 15728640,
    allowed_mime_types = ARRAY['application/pdf']::text[];

-- 4. STORAGE OBJECT RLS POLICIES FOR 'certificates' BUCKET
-- Path convention: <period_id>/<certificate_type>/<campus>/<filename>.pdf
DROP POLICY IF EXISTS "Super Admin can upload certificate PDFs" ON storage.objects;
DROP POLICY IF EXISTS "Super Admin can update certificate PDFs" ON storage.objects;
DROP POLICY IF EXISTS "Super Admin can delete certificate PDFs" ON storage.objects;
DROP POLICY IF EXISTS "Authorized admins can download campus certificate PDFs" ON storage.objects;

CREATE POLICY "Super Admin can upload certificate PDFs"
    ON storage.objects
    FOR INSERT
    TO authenticated
    WITH CHECK (
        bucket_id = 'certificates'
        AND public.is_current_user_super_admin()
    );

CREATE POLICY "Super Admin can update certificate PDFs"
    ON storage.objects
    FOR UPDATE
    TO authenticated
    USING (
        bucket_id = 'certificates'
        AND public.is_current_user_super_admin()
    )
    WITH CHECK (
        bucket_id = 'certificates'
        AND public.is_current_user_super_admin()
    );

CREATE POLICY "Super Admin can delete certificate PDFs"
    ON storage.objects
    FOR DELETE
    TO authenticated
    USING (
        bucket_id = 'certificates'
        AND public.is_current_user_super_admin()
    );

CREATE POLICY "Authorized admins can download campus certificate PDFs"
    ON storage.objects
    FOR SELECT
    TO authenticated
    USING (
        bucket_id = 'certificates'
        AND (
            public.is_current_user_super_admin()
            OR (
                public.get_current_user_role() = 'campus_admin'
                AND (storage.foldername(name))[3] = public.get_current_user_campus()
            )
        )
    );
