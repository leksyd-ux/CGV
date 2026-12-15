-- Owner-approved catalog media storage. Public bucket for catalog images.
INSERT INTO storage.buckets (id, name, public)
VALUES ('catalog-media', 'catalog-media', true)
ON CONFLICT (id) DO UPDATE SET public = true;

DROP POLICY IF EXISTS "catalog_media_public_read" ON storage.objects;
CREATE POLICY "catalog_media_public_read"
  ON storage.objects FOR SELECT
  TO public
  USING (bucket_id = 'catalog-media');

DROP POLICY IF EXISTS "catalog_media_staff_insert" ON storage.objects;
CREATE POLICY "catalog_media_staff_insert"
  ON storage.objects FOR INSERT
  TO authenticated
  WITH CHECK (
    bucket_id = 'catalog-media'
    AND EXISTS (
      SELECT 1 FROM public."User" u
      WHERE u."supabaseUid" = auth.uid()
        AND u."deletedAt" IS NULL
        AND u.role IN ('WORKER', 'SUPERVISOR', 'ADMIN', 'SUPER_ADMIN')
    )
  );

DROP POLICY IF EXISTS "catalog_media_staff_update" ON storage.objects;
CREATE POLICY "catalog_media_staff_update"
  ON storage.objects FOR UPDATE
  TO authenticated
  USING (
    bucket_id = 'catalog-media'
    AND EXISTS (
      SELECT 1 FROM public."User" u
      WHERE u."supabaseUid" = auth.uid()
        AND u."deletedAt" IS NULL
        AND u.role IN ('WORKER', 'SUPERVISOR', 'ADMIN', 'SUPER_ADMIN')
    )
  )
  WITH CHECK (
    bucket_id = 'catalog-media'
    AND EXISTS (
      SELECT 1 FROM public."User" u
      WHERE u."supabaseUid" = auth.uid()
        AND u."deletedAt" IS NULL
        AND u.role IN ('WORKER', 'SUPERVISOR', 'ADMIN', 'SUPER_ADMIN')
    )
  );

DROP POLICY IF EXISTS "catalog_media_staff_delete" ON storage.objects;
CREATE POLICY "catalog_media_staff_delete"
  ON storage.objects FOR DELETE
  TO authenticated
  USING (
    bucket_id = 'catalog-media'
    AND EXISTS (
      SELECT 1 FROM public."User" u
      WHERE u."supabaseUid" = auth.uid()
        AND u."deletedAt" IS NULL
        AND u.role IN ('WORKER', 'SUPERVISOR', 'ADMIN', 'SUPER_ADMIN')
    )
  );
