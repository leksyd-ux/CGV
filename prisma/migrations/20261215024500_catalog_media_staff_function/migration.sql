-- Storage policies run as authenticated; public."User" is not granted to that
-- role. Check staff role through a narrow SECURITY DEFINER predicate instead.
CREATE OR REPLACE FUNCTION public.is_catalog_staff()
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public."User" u
    WHERE u."supabaseUid" = auth.uid()
      AND u."deletedAt" IS NULL
      AND u.role IN ('WORKER', 'SUPERVISOR', 'ADMIN', 'SUPER_ADMIN')
  );
$$;

REVOKE ALL ON FUNCTION public.is_catalog_staff() FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.is_catalog_staff() TO authenticated;

DROP POLICY IF EXISTS "catalog_media_staff_insert" ON storage.objects;
CREATE POLICY "catalog_media_staff_insert"
  ON storage.objects FOR INSERT
  TO authenticated
  WITH CHECK (bucket_id = 'catalog-media' AND public.is_catalog_staff());

DROP POLICY IF EXISTS "catalog_media_staff_update" ON storage.objects;
CREATE POLICY "catalog_media_staff_update"
  ON storage.objects FOR UPDATE
  TO authenticated
  USING (bucket_id = 'catalog-media' AND public.is_catalog_staff())
  WITH CHECK (bucket_id = 'catalog-media' AND public.is_catalog_staff());

DROP POLICY IF EXISTS "catalog_media_staff_delete" ON storage.objects;
CREATE POLICY "catalog_media_staff_delete"
  ON storage.objects FOR DELETE
  TO authenticated
  USING (bucket_id = 'catalog-media' AND public.is_catalog_staff());
